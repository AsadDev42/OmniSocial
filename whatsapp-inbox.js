// Shared WhatsApp Inbox: workspace-scoped threads with unified triage & search,
// 24h customer reply window, local previews,
// editable saved replies, internal team whisper notes, human takeover/resume, and local workspace mode.
(() => {
  "use strict";

  const LOCAL_KEY = "sm-wa-local-threads";
  const LOCAL_RULES_KEY = "sm-wa-local-rule-drafts";
  const MAX_LOCAL_THREADS = 200;
  const SAVED_REPLIES_KEY = "sm-wa-saved-replies";
  const THREAD_META_KEY = "sm-wa-thread-meta";
  const SERVER_DRAFT_KEY = "sm-wa-server-drafts";

  const CSW_WINDOW_MS = 24 * 60 * 60 * 1000;
  const CSW_WARN_MS = 2 * 60 * 60 * 1000;

  const DEFAULT_SAVED_REPLIES = [
    {
      id: "sr-follow-up",
      title: "Follow-up check-in",
      templateName: "follow_up_check_in",
      body: "Hi, just checking in on this. Reply here whenever you're ready to continue."
    },
    {
      id: "sr-booking-confirm",
      title: "Booking confirmation",
      templateName: "appointment_confirm",
      body: "Your session is confirmed. Reply here if you need to reschedule."
    },
    {
      id: "sr-project-update",
      title: "Project update",
      templateName: "project_update",
      body: "Quick update: your latest draft is ready to review. Let us know what you think."
    }
  ];

  const TRIAGE_FILTERS = [
    { id: "all", label: "All" },
    { id: "unread", label: "Unread" },
    { id: "mine", label: "Mine" },
    { id: "unassigned", label: "Unassigned" },
    { id: "resolved", label: "Resolved" }
  ];

  const $ = id => document.getElementById(id);
  const notify = msg => { if (typeof toast === "function") toast(msg); };
  const uid = prefix => prefix + "-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  const mountTarget = $("wa-inbox-mount");
  if (!mountTarget) return;

  // Static shell; all dynamic customer, note, and saved-reply content is rendered with textContent below.
  mountTarget.outerHTML = `
    <section class="wa-inbox" aria-labelledby="wa-inbox-title" id="wa-inbox">
      <header class="wa-inbox-head">
        <div>
          <h2 id="wa-inbox-title">Conversations</h2>
          <p class="hintline" id="wa-inbox-sub">Assign, take over and reply from your WhatsApp Business number.</p>
        </div>
        <div class="wa-inbox-tools">
          <label id="wa-inbox-workspace-label" hidden>Workspace <select id="wa-inbox-workspace"></select></label>
          <button type="button" class="ghost" id="wa-inbox-refresh" hidden>Refresh</button>
          <button type="button" class="ghost" id="wa-inbox-local-btn" aria-pressed="false" hidden>This device</button>
        </div>
      </header>
      <p id="wa-inbox-status" class="hintline" role="status">Loading conversations…</p>
      <div id="wa-inbox-error" class="mod-notice" role="alert" hidden>
        <p id="wa-inbox-error-text" class="nomargin"></p>
        <div class="row mt2" id="wa-inbox-error-actions">
          <button type="button" class="ghost small" id="wa-inbox-retry-btn">Retry</button>
          <button type="button" class="ghost small" id="wa-inbox-setup-btn" hidden>Review workspace setup</button>
        </div>
      </div>
      <div id="wa-inbox-empty" class="empty" hidden>
        <strong id="wa-inbox-empty-title">No conversations yet</strong>
        <p class="sub" id="wa-inbox-empty-desc">New WhatsApp conversations show up here.</p>
        <div class="row mt2"><button type="button" class="ghost small" id="wa-inbox-empty-cta">Refresh inbox</button></div>
      </div>
      <div class="row" id="wa-inbox-cta-row">
        <button type="button" class="btn" id="wa-inbox-signin" data-act="openSettings" data-ev="click" data-args='[true,"whatsapp"]'>Open sign-in settings</button>
        <button type="button" class="ghost" id="wa-inbox-new-local" hidden>+ New conversation</button>
      </div>
      <details class="wa-guide" id="wa-rule-preview" hidden>
        <summary>Automation rules</summary>
        <p class="hintline" id="wa-rule-scope"></p>
        <p class="hintline" id="wa-rule-context" hidden></p>
        <p class="hintline" id="wa-rule-load-state" role="status" hidden></p>
        <form id="wa-rule-form">
          <label for="wa-rule-kind" class="flabel">Rule</label>
          <select id="wa-rule-kind">
            <option value="welcome">Welcome</option>
            <option value="keyword">Keyword reply</option>
            <option value="away">Away</option>
            <option value="followup">Follow-up</option>
          </select>
          <p id="wa-rule-trigger" class="hintline"></p>
          <div id="wa-rule-keyword-fields" hidden>
            <label for="wa-rule-keyword" class="flabel">Keyword or phrase</label>
            <input type="text" id="wa-rule-keyword" maxlength="60" autocomplete="off">
            <label for="wa-rule-sample" class="flabel">Sample incoming message</label>
            <input type="text" id="wa-rule-sample" maxlength="200" autocomplete="off">
          </div>
          <label for="wa-rule-text" class="flabel">Reply text</label>
          <textarea id="wa-rule-text" maxlength="1000" rows="3"></textarea>
          <p><label><input type="checkbox" id="wa-rule-paused"> Pause this preview rule</label></p>
          <div class="row">
            <button type="submit" class="ghost small">Preview rule</button>
            <button type="button" class="ghost small" id="wa-rule-save">Save rule draft</button>
            <button type="button" class="plain" id="wa-rule-discard" hidden>Discard changes</button>
          </div>
          <p id="wa-rule-status" class="hintline" role="status"></p>
          <p id="wa-rule-result" class="mod-notice" role="status" hidden></p>
        </form>
      </details>
      <p class="hintline" id="wa-meter-wrap" hidden></p>
      <div class="wa-triage-bar" id="wa-triage-bar" role="region" aria-label="Filter and search conversations" hidden>
        <div class="row" id="wa-triage-buttons" role="group" aria-label="Triage filters">
          <button type="button" class="wa-triage-btn is-active" data-triage="all" aria-pressed="true"><span>All</span><span class="meta-text" data-triage-count="all">0</span></button>
          <button type="button" class="wa-triage-btn" data-triage="unread" aria-pressed="false"><span>Unread</span><span class="meta-text" data-triage-count="unread">0</span></button>
          <button type="button" class="wa-triage-btn" data-triage="mine" aria-pressed="false"><span>Mine</span><span class="meta-text" data-triage-count="mine">0</span></button>
          <button type="button" class="wa-triage-btn" data-triage="unassigned" aria-pressed="false"><span>Unassigned</span><span class="meta-text" data-triage-count="unassigned">0</span></button>
          <button type="button" class="wa-triage-btn" data-triage="resolved" aria-pressed="false"><span>Resolved</span><span class="meta-text" data-triage-count="resolved">0</span></button>
        </div>
        <input type="search" id="wa-inbox-search" aria-label="Search conversations" placeholder="Search conversations" autocomplete="off" spellcheck="false">
      </div>
      <div class="wa-inbox-grid" id="wa-inbox-grid" hidden>
        <section class="wa-list-pane" aria-labelledby="wa-inbox-list-title">
          <h3 id="wa-inbox-list-title">Conversations</h3>
          <ul id="wa-inbox-list" class="wa-inbox-list"></ul>
          <button type="button" class="ghost small" id="wa-conversations-older" aria-controls="wa-inbox-list" hidden>Load older conversations</button>
          <p id="wa-conversations-page-status" class="meta-text" role="status" hidden></p>
        </section>
        <section class="wa-thread-pane" aria-labelledby="wa-inbox-thread-title">
          <div class="wa-thread-header">
            <div class="wa-thread-head-main">
              <button type="button" class="plain wa-back-to-list" id="wa-back-to-list" aria-label="Back to conversations"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="M15 18l-6-6 6-6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Back</span></button>
              <span class="wa-row-ava wa-thread-ava" id="wa-thread-ava" aria-hidden="true">WA</span>
              <div class="wa-thread-ident">
                <div class="wa-thread-title-row">
                  <h3 id="wa-inbox-thread-title" tabindex="-1">Conversation</h3>
                  <span class="mod-badge" id="wa-resolved-badge" hidden>Resolved</span>
                  <span class="wa-csw-pill" id="wa-csw-pill" hidden></span>
                </div>
                <span id="wa-bot-badge"></span>
              </div>
            </div>
            <div class="wa-thread-bar" id="wa-thread-bar" hidden>
              <button type="button" class="ghost small" id="wa-takeover-btn" aria-pressed="false" aria-describedby="wa-takeover-error">Take over</button>
              <button type="button" class="ghost small" id="wa-resolve-btn" aria-pressed="false">Resolve</button>
              <details class="wa-thread-more" id="wa-thread-more">
                <summary>Assign &amp; more</summary>
                <div class="wa-thread-options">
                  <label>Assigned to <select id="wa-assign-select" aria-label="Assign conversation to teammate"></select></label>
                  <button type="button" class="plain" id="wa-log-contact-btn">Save to Contacts</button>
                </div>
              </details>
            </div>
          </div>
          <p id="wa-takeover-error" class="mod-notice" role="status" hidden></p>
          <p id="wa-inbox-thread-state" role="status">Select a conversation</p>
          <button type="button" class="ghost small" id="wa-history-older" aria-controls="wa-inbox-thread" hidden>Load older messages</button>
          <p id="wa-history-status" class="meta-text" role="status" hidden></p>
          <ol id="wa-inbox-thread" class="wa-inbox-thread"></ol>
          <div class="wa-composer-dock" id="wa-composer-dock" data-wa-composer-mode="reply">
            <div class="wa-composer-tabs" id="wa-composer-tabs" role="tablist" aria-label="Message tools">
              <button type="button" class="wa-ctab" role="tab" data-wa-cmode="reply" aria-selected="true">Reply</button>
              <button type="button" class="wa-ctab" role="tab" data-wa-cmode="note" aria-selected="false">Internal note</button>
              <button type="button" class="wa-ctab" role="tab" data-wa-cmode="saved" aria-selected="false">Saved replies</button>
            </div>
            <form class="wa-reply-box" id="wa-reply-form" hidden>
              <div class="mod-notice" id="wa-billing-guard" role="status" hidden></div>
              <div class="wa-reply-row wa-reply-top">
                <select id="wa-template-select" aria-label="Reply mode or template"></select>
                <span class="meta-text" id="wa-reply-mode-hint">Connect the WhatsApp companion to send live replies</span>
              </div>
              <div class="wa-reply-input-row">
                <textarea id="wa-reply-text" rows="2" placeholder="Write a WhatsApp reply…" aria-label="WhatsApp reply message"></textarea>
                <div class="wa-reply-submit-col">
                  <button type="submit" class="btn wa-send-btn" id="wa-reply-send-btn" aria-describedby="wa-billing-guard wa-reply-mode-hint wa-draft-save-error" disabled>Send</button>
                  <button type="button" class="ghost small" id="wa-reply-draft-btn" aria-describedby="wa-draft-save-error">Draft</button>
                </div>
              </div>
              <p class="mod-notice" id="wa-draft-save-error" role="status" hidden></p>
            </form>
            <details class="wa-thread-extra" id="wa-note-tools"><summary>Internal note</summary>
            <div class="wa-whisper-note" id="wa-whisper-box" hidden>
              <div class="wa-reply-row">
                <label class="flabel nomargin" for="wa-whisper-input">Internal team note</label>
                <span class="meta-text" id="wa-whisper-scope">Internal note · never sent to the customer</span>
              </div>
              <textarea id="wa-whisper-input" rows="2" placeholder="Leave a handoff note for your team…" aria-describedby="wa-whisper-scope wa-whisper-status"></textarea>
              <div class="wa-reply-row">
                <p class="meta-text nomargin" id="wa-whisper-status" role="status" hidden></p>
                <button type="button" class="btn small" id="wa-whisper-add-btn">Add note</button>
              </div>
            </div>
            </details>
            <details class="wa-thread-extra" id="wa-reply-tools"><summary>Saved replies</summary>
            <div class="wa-saved-replies" id="wa-saved-replies" hidden>
              <div class="wa-reply-row">
                <div><strong>Saved replies</strong> <span class="meta-text" id="wa-sr-count"></span></div>
                <div class="row">
                  <button type="button" class="plain" id="wa-sr-restore-btn" hidden>Restore defaults</button>
                  <button type="button" class="ghost small" id="wa-sr-toggle-btn" aria-expanded="false" aria-controls="wa-sr-add-box">New snippet</button>
                </div>
              </div>
              <div id="wa-sr-add-box" hidden>
                <div class="mod-form-grid">
                  <div>
                    <label class="flabel" for="wa-sr-title">Snippet title</label>
                    <input id="wa-sr-title" placeholder="Pricing follow-up" autocomplete="off">
                  </div>
                  <div>
                    <label class="flabel" for="wa-sr-tpl">Meta template name (optional)</label>
                    <input id="wa-sr-tpl" placeholder="follow_up_check_in" autocomplete="off" spellcheck="false">
                  </div>
                </div>
                <div class="field mt3">
                  <label class="flabel" for="wa-sr-body">Reply text</label>
                  <textarea id="wa-sr-body" rows="2" placeholder="Write the message you'll reuse"></textarea>
                </div>
                <div class="row">
                  <button type="button" class="btn" id="wa-sr-save-btn">Save snippet</button>
                  <button type="button" class="plain" id="wa-sr-cancel-btn">Cancel</button>
                </div>
              </div>
              <div id="wa-sr-list" class="list"></div>
            </div>
            </details>
          </div>
        </section>
      </div>
    </section>
  `;

  const page = $("s-whatsapp");
  const inboxPage = $("s-inbox"), reader = $("wa-inbox");
  const setupMethods = document.createElement("div");
  setupMethods.className = "wa-connection-methods";
  setupMethods.innerHTML = `<h2>Connect a WhatsApp number</h2>
    <div class="wa-method"><div><h3>Meta Cloud API</h3><p class="hintline">For an eligible Business number. Set it up in the Companion dashboard.</p></div><button type="button" class="ghost">Open setup instructions</button></div>
    <div class="wa-method"><div><h3>Confirm on your phone</h3><p class="hintline">Not available here yet. Personal WhatsApp Web does not connect this inbox.</p></div></div>`;
  const serviceSetup = $("wa-companion");
  serviceSetup?.before(setupMethods);
  setupMethods.querySelector("button").addEventListener("click", () => {
    const guide = $("wa-setup-guide");
    if (!serviceSetup || !guide) return;
    serviceSetup.open = guide.open = true;
    guide.querySelector("summary")?.focus();
  });

  const readerHome = document.createComment("WhatsApp reader home");
  reader.before(readerHome);
  let inboxHost = null;
  const readerActive = () => inboxHost
    ? inboxPage.classList.contains("active") && inboxHost.open && !inboxHost.parentElement.hidden && !inboxPage.dataset.inboxView
    : page.classList.contains("active");
  const picker = $("wa-inbox-workspace"), label = $("wa-inbox-workspace-label");
  const refresh = $("wa-inbox-refresh"), signin = $("wa-inbox-signin"), grid = $("wa-inbox-grid");
  const localBtn = $("wa-inbox-local-btn"), newLocalBtn = $("wa-inbox-new-local");
  const list = $("wa-inbox-list"), thread = $("wa-inbox-thread"), title = $("wa-inbox-thread-title");
  const olderButton = $("wa-history-older"), historyStatus = $("wa-history-status");
  const olderListButton = $("wa-conversations-older"), olderListStatus = $("wa-conversations-page-status");
  function paintListHistory(scope = liveInbox, message = "") {
    olderListButton.hidden = !scope?.listCursor;
    olderListButton.disabled = !!scope?.listBusy;
    olderListStatus.hidden = !message;
    olderListStatus.textContent = message;
  }
  olderListButton.addEventListener("click", async () => {
    const scope = liveInbox;
    if (!liveCurrent(scope) || scope.listBusy || !scope.listCursor) return;
    const cursor = scope.listCursor;
    const current = () => liveCurrent(scope) && scope.listCursor === cursor;
    scope.listBusy = true;
    paintListHistory(scope, "Loading older conversations…");
    let message = "";
    try {
      const data = await beFetch(scope.path + "?before=" + encodeURIComponent(cursor),
        { quietRead: true, cache: "no-store", redirect: "error" });
      if (!current()) return;
      if (!Array.isArray(data?.conversations) || data.conversations.some(r => !idOk(r?.id)) || !Object.hasOwn(data, "nextCursor")) {
        throw new Error("Conversation history unavailable");
      }
      const existing = new Set(rows.map(r => r.id));
      const additional = data.conversations.filter(r => {
        if (existing.has(r.id)) return false;
        existing.add(r.id);
        return true;
      });
      rows.push(...additional);
      scope.listHistoryLoaded = true;
      scope.listCursor = data.nextCursor === cursor ? null : historyCursor(data.nextCursor);
      paintLiveRows();
      status.textContent = rows.length + (rows.length === 1 ? " conversation" : " conversations") + (scope.listCursor ? " loaded" : "");
      message = additional.length ? "Older conversations loaded." : "No more conversations were returned.";
      if (!scope.listCursor && document.activeElement === olderListButton) searchInput.focus({ preventScroll: true });
    } catch (error) {
      if ([401, 403].includes(error?.status) && scope === liveInbox && (!backend.token || current())) {
        clear();
        setInboxEmpty(false);
        status.textContent = report(error);
      } else if (current()) message = "Couldn’t load older conversations. Try again.";
    } finally {
      scope.listBusy = false;
      if (liveCurrent(scope)) paintListHistory(scope, message);
    }
  });
  function historyCursor(value) {
    return typeof value === "string" && value.length <= 1413 && /^v1\.[A-Za-z0-9_-]{2,1366}\.[A-Za-z0-9_-]{43}$/.test(value) ? value : null;
  }
  function mergeThreadMessages(older, newer) {
    return [...new Map([...older, ...newer].filter(m => typeof m.id === "string").map(m => [m.id, m])).values()]
      .sort((a, b) => (Date.parse(a.timestamp) || 0) - (Date.parse(b.timestamp) || 0));
  }
  function paintHistory(open = loadedThread, message = "") {
    olderButton.hidden = !open?.nextCursor;
    olderButton.disabled = !!open?.historyBusy;
    historyStatus.hidden = !message;
    historyStatus.textContent = message;
  }
  olderButton.addEventListener("click", async () => {
    const open = loadedThread;
    if (localMode || !open?.nextCursor || open.historyBusy || !currentThread(open.row)) return;
    const cursor = open.nextCursor, ctx = auth(), version = threadEpoch, rowId = open.row.id;
    const current = () => authorized(ctx) && loadedThread === open && threadEpoch === version && currentThread(open.row);
    open.historyBusy = true;
    paintHistory(open, "Loading older messages…");
    let note = "";
    try {
      const data = await beFetch(open.path + "/" + encodeURIComponent(rowId) + "?before=" + encodeURIComponent(cursor),
        { quietRead: true, cache: "no-store", redirect: "error" });
      if (!current()) return;
      if (!Array.isArray(data?.messages) || data.messages.some(m => m?.conversationId !== rowId) || !Object.hasOwn(data, "nextCursor")) {
        throw new Error("Message history unavailable");
      }
      const existing = messagesCache.get(rowId) || [];
      const combined = mergeThreadMessages(data.messages, existing);
      const scrollTop = thread.scrollTop, height = thread.scrollHeight;
      open.historyLoaded = true;
      open.nextCursor = data.nextCursor === cursor ? null : historyCursor(data.nextCursor);
      messagesCache.set(rowId, combined);
      renderMessages(combined, rowId);
      thread.scrollTop = scrollTop + Math.max(0, thread.scrollHeight - height);
      if (!open.nextCursor && document.activeElement === olderButton) title.focus({ preventScroll: true });
      note = combined.length === existing.length ? "No more messages were returned." : "Older messages loaded.";
    } catch (error) {
      if ([401, 403].includes(error?.status) && loadedThread === open && (!backend.token || current())) {
        clear();
        status.textContent = report(error);
      } else if (current()) note = "Couldn’t load older messages. Try again.";
    } finally {
      open.historyBusy = false;
      if (current()) paintHistory(open, note);
    }
  });
  const status = $("wa-inbox-status"), threadState = $("wa-inbox-thread-state");
  const inboxErrorBox = $("wa-inbox-error"), inboxErrorText = $("wa-inbox-error-text"), inboxRetryBtn = $("wa-inbox-retry-btn");
  const inboxEmptyBox = $("wa-inbox-empty"), inboxEmptyTitle = $("wa-inbox-empty-title"), inboxEmptyDesc = $("wa-inbox-empty-desc"), inboxEmptyCta = $("wa-inbox-empty-cta");
  const inboxErrorActions = $("wa-inbox-error-actions"), inboxSetupBtn = $("wa-inbox-setup-btn");
  function setInboxError(msg, action = "retry") {
    if (!inboxErrorBox || !inboxErrorText) return;
    const text = String(msg || "").trim();
    inboxErrorText.textContent = text;
    inboxErrorBox.hidden = !text;
    inboxErrorActions.hidden = !text || !action;
    inboxRetryBtn.hidden = action !== "retry";
    inboxSetupBtn.hidden = action !== "setup";
  }
  function setInboxEmpty(show, titleText, descText, ctaText) {
    if (!inboxEmptyBox) return;
    inboxEmptyBox.hidden = !show;
    if (inboxEmptyCta) inboxEmptyCta.hidden = !show || !ctaText;
    if (show) {
      if (inboxEmptyTitle && titleText) inboxEmptyTitle.textContent = titleText;
      if (inboxEmptyDesc && descText) inboxEmptyDesc.textContent = descText;
      if (inboxEmptyCta && ctaText) inboxEmptyCta.textContent = ctaText;
    }
  }
  inboxRetryBtn?.addEventListener("click", () => {
    setInboxError("");
    if (localMode) enterLocalMode();
    else void fetchList(selected);
  });
  const canReviewWorkspaceSetup = () => ["owner", "admin"].includes(workspaces.find(w => String(w.id) === picker.value)?.role);
  function openWorkspaceSetup() {
    const guide = $("wa-setup-guide"), service = $("wa-companion");
    if (!readerActive() || localMode || !canReviewWorkspaceSetup() || !guide || !service) return;
    if (inboxHost) openSection("whatsapp");
    service.open = true;
    guide.open = true;
    guide.querySelector("summary")?.focus();
  }
  inboxSetupBtn.addEventListener("click", () => {
    if (!inboxSetupBtn.hidden) openWorkspaceSetup();
  });
  inboxEmptyCta?.addEventListener("click", () => {
    if (inboxEmptyBox.hidden || inboxEmptyCta.hidden) return;
    if (localMode) newLocalBtn?.click();
    else if (liveCurrent(liveInbox) && !rows.length) openWorkspaceSetup();
  });
  const threadBar = $("wa-thread-bar"), assignSel = $("wa-assign-select"), botBadge = $("wa-bot-badge");
  const resolvedBadge = $("wa-resolved-badge"), cswPill = $("wa-csw-pill");
  const takeoverError = $("wa-takeover-error");
  const takeoverBtn = $("wa-takeover-btn"), resolveBtn = $("wa-resolve-btn"), logContactBtn = $("wa-log-contact-btn");
  const replyForm = $("wa-reply-form"), tplSel = $("wa-template-select"), replyText = $("wa-reply-text");
  const replyDraftBtn = $("wa-reply-draft-btn"), replyHint = $("wa-reply-mode-hint");
  const draftSaveError = $("wa-draft-save-error");
  const billingGuard = $("wa-billing-guard");
  const meterWrap = $("wa-meter-wrap"), sendButton = $("wa-reply-send-btn");
  const triageBar = $("wa-triage-bar"), triageButtonsWrap = $("wa-triage-buttons"), searchInput = $("wa-inbox-search");
  const whisperBox = $("wa-whisper-box"), whisperScope = $("wa-whisper-scope");
  const whisperInput = $("wa-whisper-input"), whisperAddBtn = $("wa-whisper-add-btn");
  const whisperStatus = $("wa-whisper-status");
  const savedRepliesBox = $("wa-saved-replies"), srCount = $("wa-sr-count");
  const srRestoreBtn = $("wa-sr-restore-btn"), srToggleBtn = $("wa-sr-toggle-btn");
  const srAddBox = $("wa-sr-add-box"), srTitle = $("wa-sr-title"), srTpl = $("wa-sr-tpl"), srBody = $("wa-sr-body");
  const srSaveBtn = $("wa-sr-save-btn"), srCancelBtn = $("wa-sr-cancel-btn"), srList = $("wa-sr-list");

  const kinds = {
    image: "Image",
    audio: "Audio message",
    video: "Video",
    document: "Document",
    sticker: "Sticker",
    location: "Location"
  };
  const receipts = {
    received: "Received",
    draft: "Draft (not sent)",
    local_preview: "Saved reply (not sent yet)",
    template_preview: "Saved template reply (not sent yet)",
    queued: "Queued",
    accepted: "Accepted by WhatsApp (delivery not confirmed)",
    sent: "Accepted by WhatsApp (delivery not confirmed)",
    dry_run: "Draft reply (not sent)",
    unconfirmed: "Delivery unconfirmed",
    delivered: "Delivered",
    read: "Read",
    failed: "Failed"
  };

  let epoch = 0, threadEpoch = 0, rows = [], selected = "", localMode = false;
  let activeMeta = { assignee: "", humanTakeover: false, resolved: false };
  let assignees = null;
  let assignRequest = null;
  let assignmentThreadReady = false;
  let triageFilter = "all";
  let searchQuery = "";
  let savedReplies = [];
  let threadMetaMap = {};
  let loadedThread = null;
  let replyEditRevision = 0, replyLoadedRevision = 0;
  const pendingNotes = new Map(), noteRetries = new Map();
  const pendingReplies = new Map(), replyRetries = new Map();
  let cswTimer = 0;
  let liveInbox = null, liveTimer = 0, liveVisit = 0;
  let inboxWriteSeq = 0, inboxWrites = 0;
  const liveDelay = 20000, maxLiveDelay = 120000;
  const messagesCache = new Map();

  const auth = () => ({ token: backend.token, url: backend.url, workspace: workspaceId });
  const authorized = a => readerActive() && a.token && a.token === backend.token &&
    a.url === backend.url && a.workspace === workspaceId;
  const route = () => "/api/workspaces/" + Number(picker.value) + "/whatsapp/inbox";
  const idOk = id => typeof id === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(id);
  const date = value => {
    if (!value) return "";
    const time = new Date(value);
    return Number.isNaN(time.getTime()) ? "" : time.toLocaleString("en", { dateStyle: "medium", timeStyle: "short" });
  };
  const node = (tag, text, className) => {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (className) el.className = className;
    return el;
  };
  const name = row => row.displayName || "WhatsApp contact";

  function loadServerDrafts() {
    try {
      const raw = JSON.parse(sessionStorage.getItem(SERVER_DRAFT_KEY) || "{}");
      return raw && typeof raw === "object" ? raw : {};
    } catch { return {}; }
  }
  // One tab may switch between workspaces, servers and users. Never infer the
  // owner of a legacy unscoped draft or downgrade a template to a regular reply.
  const draftKey = id => JSON.stringify([backend.url, backend.email, picker.value, id]);
  function saveServerDraft(convId, text) {
    try {
      const all = loadServerDrafts();
      const revision = uid("draft");
      all[draftKey(convId)] = { body: text, templateName: tplSel.value, revision };
      sessionStorage.setItem(SERVER_DRAFT_KEY, JSON.stringify(all));
      replyEditRevision++;
      return true;
    } catch { return false; }
  }
  // A receipt can arrive after navigation. Only consume the exact saved
  // revision handed off by that request; later edits and other scopes stay put.
  function consumeServerDraft(key, saved) {
    try {
      const all = loadServerDrafts(), stored = all[key];
      if (!stored || stored.body !== saved.body || stored.templateName !== saved.templateName ||
          stored.revision !== saved.revision) return false;
      delete all[key];
      sessionStorage.setItem(SERVER_DRAFT_KEY, JSON.stringify(all));
      return true;
    } catch { return false; }
  }

  function loadSavedReplies() {
    try {
      const raw = localStorage.getItem(SAVED_REPLIES_KEY);
      if (raw === null) {
        return DEFAULT_SAVED_REPLIES.map(item => ({ ...item }));
      }
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed
          .filter(x => x && typeof x === "object" && typeof x.title === "string" && typeof x.body === "string")
          .slice(0, 100)
          .map((x, idx) => ({
            id: typeof x.id === "string" && x.id ? x.id : "sr-" + idx,
            title: x.title.trim().slice(0, 80) || "Saved reply",
            templateName: typeof x.templateName === "string" ? x.templateName.trim().slice(0, 80) : "",
            body: x.body.trim().slice(0, 2000)
          }))
          .filter(x => x.body);
      }
    } catch {}
    return DEFAULT_SAVED_REPLIES.map(item => ({ ...item }));
  }
  function persistSavedReplies(items) {
    savedReplies = items.slice(0, 100);
    try {
      const raw = JSON.stringify(savedReplies);
      localStorage.setItem(SAVED_REPLIES_KEY, raw);
      window.recordBackupBaselineKey?.(SAVED_REPLIES_KEY, raw);
    } catch {}
  }

  function loadThreadMeta() {
    try {
      const raw = JSON.parse(localStorage.getItem(THREAD_META_KEY) || "{}");
      return raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    } catch { return {}; }
  }
  function saveThreadMeta() {
    try {
      const raw = JSON.stringify(threadMetaMap);
      localStorage.setItem(THREAD_META_KEY, raw);
      window.recordBackupBaselineKey?.(THREAD_META_KEY, raw);
    } catch {}
  }
  function metaScopeKey(convId) {
    if (localMode) return "local:" + convId;
    return JSON.stringify([backend.url || "", backend.email || "", picker.value || "", convId]);
  }
  function readScopedMetaEntry(convId) {
    const scoped = threadMetaMap[metaScopeKey(convId)];
    if (scoped && typeof scoped === "object") return scoped;
    // Backward-compatible read fallback for legacy unscoped local entries only.
    if (localMode && threadMetaMap[convId] && typeof threadMetaMap[convId] === "object") {
      return threadMetaMap[convId];
    }
    return null;
  }
  function getConvMeta(convId) {
    const entry = readScopedMetaEntry(convId);
    if (!entry) return { resolved: false, whisperNotes: [] };
    return {
      resolved: Boolean(entry.resolved),
      whisperNotes: Array.isArray(entry.whisperNotes)
        ? entry.whisperNotes.filter(n => n && typeof n.text === "string" && n.text.trim())
        : []
    };
  }
  function isRowResolved(row) {
    if (!row) return false;
    const meta = readScopedMetaEntry(row.id);
    if (meta && typeof meta.resolved === "boolean") return meta.resolved;
    return Boolean(row.resolved);
  }
  function getWhisperNotes(row) {
    if (!row) return [];
    if (!localMode) return loadedThread?.row === row && authorized(loadedThread.auth)
      && Array.isArray(loadedThread.notes) ? loadedThread.notes : [];
    const seen = new Set();
    const merged = [];
    const pushNote = n => {
      if (!n || typeof n.text !== "string" || !n.text.trim()) return;
      const nid = String(n.id || (n.createdAt + ":" + n.text.slice(0, 24)));
      if (seen.has(nid)) return;
      seen.add(nid);
      merged.push({
        id: nid,
        author: typeof n.author === "string" && n.author.trim() ? n.author.trim() : "Team",
        text: n.text.trim(),
        createdAt: n.createdAt || ""
      });
    };
    const meta = getConvMeta(row.id);
    meta.whisperNotes.forEach(pushNote);
    if (Array.isArray(row.whisperNotes)) row.whisperNotes.forEach(pushNote);
    return merged.sort((a, b) => Date.parse(a.createdAt || 0) - Date.parse(b.createdAt || 0));
  }
  function setConvMeta(convId, patch) {
    const row = rows.find(r => r.id === convId);
    const prev = getConvMeta(convId);
    const prevResolved = row ? isRowResolved(row) : prev.resolved;
    const prevNotes = row && localMode ? getWhisperNotes(row) : prev.whisperNotes;
    const next = {
      resolved: patch.resolved !== undefined ? Boolean(patch.resolved) : prevResolved,
      whisperNotes: patch.whisperNotes !== undefined ? patch.whisperNotes.slice(-50) : prevNotes
    };
    threadMetaMap[metaScopeKey(convId)] = next;
    saveThreadMeta();
    if (localMode && row) {
      row.resolved = next.resolved;
      row.whisperNotes = next.whisperNotes;
      saveLocalThreads(rows);
    }
    return next;
  }

  // A browser can count its own previews, not provider usage, fees or another workspace's messages.
  function paintReplyContext() {
    if (!localMode) {
      const pricing = node("a", "Meta pricing");
      pricing.href = "https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing/";
      pricing.target = "_blank";
      pricing.rel = "noopener noreferrer";
      meterWrap.replaceChildren("Regular replies need an open 24-hour window. Meta and provider fees may apply. ", pricing);
      return;
    }
    const previews = rows.reduce((n, row) => n + (Array.isArray(row.messages)
      ? row.messages.filter(m => m?.direction === "outbound" &&
          ["local_preview", "template_preview"].includes(m.status)).length : 0), 0);
    meterWrap.textContent = previews + (previews === 1 ? " reply" : " replies") + " saved on this device";
  }

  // A rehearsal, not a scheduler. Only explicit draft saves persist.
  const rulePanel = $("wa-rule-preview"), ruleForm = $("wa-rule-form");
  const ruleKind = $("wa-rule-kind"), ruleTrigger = $("wa-rule-trigger"), ruleText = $("wa-rule-text");
  const rulePaused = $("wa-rule-paused"), ruleKeyword = $("wa-rule-keyword"), ruleSample = $("wa-rule-sample");
  const ruleKeywordFields = $("wa-rule-keyword-fields"), ruleResult = $("wa-rule-result");
  const ruleSave = $("wa-rule-save"), ruleDiscard = $("wa-rule-discard"), ruleStatus = $("wa-rule-status");
  const ruleEvents = Object.freeze({
    welcome: "When a customer sends their first message.",
    keyword: "When a message includes your keyword.",
    away: "When a message arrives outside your working hours.",
    followup: "When a follow-up is due."
  });
  let localRules = {}, ruleBaseline = null, ruleStorageReady = false, editingRule = "welcome";
  let workspaceRuleScope = null;
  const ruleScopeLabel = $("wa-rule-scope"), ruleLoadState = $("wa-rule-load-state");
  const ruleContext = $("wa-rule-context");
  let ruleContextKey = "";
  const ruleConversation = () => localMode ? rows.find(row => row.id === selected) : null;
  const browserRuleLabel = "Save to keep this rule draft after reloading. The preview uses a sample message and never sends or schedules anything.";
  const workspaceRuleLabel = "Save drafts for workspace owners and admins. Preview and pause never change your companion settings.";
  const ruleScopeCurrent = view => view && view === workspaceRuleScope && liveCurrent(view.live);
  const canEditRule = () => localMode || (ruleScopeCurrent(workspaceRuleScope) && workspaceRuleScope.stamp);
  function ruleLoadMessage(message = "") {
    ruleLoadState.hidden = !message;
    ruleLoadState.textContent = message;
  }
  function setRuleView(mode) {
    rulePanel.hidden = !mode;
    rulePanel.open = false;
    rulePanel.querySelector("summary").textContent = mode === "workspace" ? "Workspace automation drafts" : "Automation rules";
    ruleScopeLabel.textContent = mode === "workspace" ? workspaceRuleLabel : browserRuleLabel;
    paintRuleContext();
    ruleForm.hidden = mode === "workspace";
    ruleLoadMessage();
    showRuleResult();
    ruleStatus.textContent = "";
    paintRuleDiscard();
  }
  function clearWorkspaceRuleView() {
    if (!workspaceRuleScope) return;
    workspaceRuleScope = null;
    localRules = {};
    paintLocalRule();
    if (!localMode) setRuleView(null);
  }
  function enableWorkspaceRuleView(live) {
    const candidate = workspaces.find(w => String(w.id) === picker.value);
    if (!["owner", "admin"].includes(candidate?.role)) return;
    workspaceRuleScope = {
      live, path: live.path.replace(/inbox$/, "rule-drafts"), workspace: Number(candidate.id),
      stamp: "", busy: false, revisions: new Map()
    };
    localRules = {};
    editingRule = "welcome";
    paintLocalRule();
    setRuleView("workspace");
  }
  function validWorkspaceRule(draft) {
    return draft && Object.hasOwn(ruleEvents, draft.kind) && typeof draft.reply === "string" &&
      draft.reply.length <= 1000 && typeof draft.keyword === "string" && draft.keyword.length <= 60 &&
      typeof draft.paused === "boolean" && Number.isSafeInteger(draft.revision) && draft.revision > 0;
  }
  rulePanel.addEventListener("toggle", async () => {
    const view = workspaceRuleScope;
    if (!rulePanel.open || !ruleScopeCurrent(view) || view.stamp || view.busy) return;
    view.busy = true;
    ruleLoadMessage("Loading workspace drafts…");
    try {
      const data = await beFetch(view.path, { quietRead: true, cache: "no-store", redirect: "error" });
      if (!ruleScopeCurrent(view)) return;
      if (data?.workspaceId !== view.workspace || data.draftOnly !== true || !/^[\da-f]{64}$/.test(data.stamp || "") ||
          !Array.isArray(data.drafts) || data.drafts.length > 4 || !data.drafts.every(validWorkspaceRule) ||
          new Set(data.drafts.map(d => d.kind)).size !== data.drafts.length) throw new Error("Invalid workspace draft response");
      view.stamp = data.stamp;
      for (const draft of data.drafts) {
        localRules[draft.kind] = { reply: draft.reply, keyword: draft.keyword, paused: draft.paused };
        view.revisions.set(draft.kind, draft.revision);
      }
      paintLocalRule();
      ruleLoadMessage();
      ruleForm.hidden = false;
    } catch (error) {
      if (ruleScopeCurrent(view)) ruleLoadMessage(error?.status === 403 ?
        "Only a workspace owner or admin can manage these drafts." :
        "Couldn’t load workspace drafts. Close and reopen this panel to retry.");
    } finally { view.busy = false; }
  });
  async function saveWorkspaceRule(current) {
    const view = workspaceRuleScope, kind = editingRule;
    if (!ruleScopeCurrent(view) || view.busy || !view.stamp) return;
    const revision = view.revisions.get(kind) || 0;
    view.busy = true;
    ruleSave.disabled = true;
    paintRuleDiscard();
    try {
      const data = await beFetch(view.path + "/" + kind, {
        method: "PUT", redirect: "error", body: JSON.stringify({ ...current, stamp: view.stamp, revision })
      });
      if (!ruleScopeCurrent(view)) return;
      const draft = data?.draft;
      if (data?.workspaceId !== view.workspace || data.stamp !== view.stamp || data.draftOnly !== true ||
          !validWorkspaceRule(draft) || draft.kind !== kind || draft.revision !== revision + 1 ||
          draft.reply !== current.reply || draft.keyword !== current.keyword || draft.paused !== current.paused) {
        throw new Error("Invalid workspace draft response");
      }
      localRules[kind] = current;
      view.revisions.set(kind, draft.revision);
      ruleStatus.textContent = JSON.stringify(ruleDraft()) === JSON.stringify(current) ?
        "Workspace draft saved. Live automation is unchanged." : "Earlier draft saved. Your latest edits aren’t saved yet.";
    } catch (error) {
      if (ruleScopeCurrent(view) && error?.status === 403) {
        clearWorkspaceRuleView();
      } else if (ruleScopeCurrent(view)) ruleStatus.textContent = error?.status === 409 ?
        "The saved draft or workspace binding changed. Copy your text before reloading." :
        "Couldn’t save the workspace draft. Your text is still here.";
    } finally {
      view.busy = false;
      if (ruleScopeCurrent(view)) {
        ruleSave.disabled = false;
        paintRuleDiscard();
      }
    }
  }
  const ruleField = (value, max) => typeof value === "string" ? value.slice(0, max) : "";
  function loadLocalRules() {
    localRules = {};
    ruleStorageReady = false;
    try {
      ruleBaseline = localStorage.getItem(LOCAL_RULES_KEY);
      ruleStorageReady = true;
      const data = JSON.parse(ruleBaseline || "{}");
      for (const kind of Object.keys(ruleEvents)) {
        const record = data?.[kind];
        if (record && typeof record === "object") localRules[kind] = {
          reply: ruleField(record.reply, 1000), keyword: kind === "keyword" ? ruleField(record.keyword, 60) : "",
          paused: record.paused === true
        };
      }
    } catch { /* Invalid old data can be replaced only on an explicit Save. */ }
    // Welcome and away used to be typed a second time under Agent preferences. Offer that text here as the starting draft.
    let old = null;
    try { old = JSON.parse(localStorage.getItem("sm-whatsapp") || "null"); } catch { /* Nothing to carry over. */ }
    for (const kind of ["welcome", "away"]) {
      if (!localRules[kind] && typeof old?.[kind] === "string" && old[kind].trim()) {
        localRules[kind] = { reply: ruleField(old[kind], 1000), keyword: "", paused: false };
      }
    }
  }
  function ruleDraft() {
    return { reply: ruleText.value.slice(0, 1000), keyword: editingRule === "keyword" ? ruleKeyword.value.slice(0, 60) : "",
      paused: rulePaused.checked };
  }
  const blankRule = () => ({ reply: "", keyword: "", paused: false });
  const ruleValue = () => JSON.stringify(ruleDraft());
  const ruleHasChanges = () => ruleValue() !== JSON.stringify(localRules[editingRule] || blankRule());
  function paintRuleDiscard() {
    ruleDiscard.hidden = !canEditRule() || !ruleHasChanges();
    ruleDiscard.disabled = !!workspaceRuleScope?.busy;
  }
  function showRuleResult(text = "") {
    ruleResult.hidden = !text;
    ruleResult.textContent = text;
  }
  function paintRuleContext() {
    const row = ruleConversation();
    const takenOver = Boolean(row?.humanTakeover);
    const key = row ? JSON.stringify([row.id, takenOver]) : "";
    if (key !== ruleContextKey) showRuleResult();
    ruleContextKey = key;
    ruleContext.hidden = !localMode;
    const message = !localMode ? "" : row
      ? "Conversation: " + name(row).slice(0, 160) + " · takeover " + (takenOver ? "on" : "off")
      : "Not tied to a conversation. Open one to include its takeover state.";
    if (ruleContext.textContent !== message) ruleContext.textContent = message;
  }
  function paintLocalRule() {
    const saved = localRules[editingRule] || blankRule();
    ruleKind.value = editingRule;
    ruleTrigger.textContent = ruleEvents[editingRule];
    ruleKeywordFields.hidden = editingRule !== "keyword";
    ruleText.value = saved.reply;
    ruleKeyword.value = saved.keyword;
    ruleSample.value = "";
    rulePaused.checked = saved.paused;
    showRuleResult();
    ruleSave.disabled = false;
    paintRuleDiscard();
    ruleStatus.textContent = !localMode || ruleStorageReady ? "" : "Browser storage is unavailable. You can still preview a rule.";
  }
  ruleKind.addEventListener("change", () => {
    if (!canEditRule() || !Object.hasOwn(ruleEvents, ruleKind.value)) return;
    if (workspaceRuleScope?.busy) { ruleKind.value = editingRule; return; }
    if (ruleHasChanges()) {
      ruleKind.value = editingRule;
      ruleStatus.textContent = "Save this draft or discard your changes before switching rules.";
      return;
    }
    editingRule = ruleKind.value;
    paintLocalRule();
  });
  ruleForm.addEventListener("input", e => {
    if (e.target === ruleKind) return;
    showRuleResult();
    ruleStatus.textContent = "";
    paintRuleDiscard();
  });
  ruleDiscard.addEventListener("click", async () => {
    if (!canEditRule() || workspaceRuleScope?.busy || !ruleHasChanges() || typeof askConfirm !== "function") return;
    const request = { epoch, kind: editingRule, value: ruleValue(), view: workspaceRuleScope, local: localMode };
    const confirmed = await askConfirm("Discard the unsaved rule changes? Keep the last saved draft shown in this tab.",
      { safeDefault: true, okLabel: "Discard changes" });
    if (request.epoch !== epoch || request.kind !== editingRule || request.value !== ruleValue() ||
        request.view !== workspaceRuleScope || request.local !== localMode || !canEditRule() || workspaceRuleScope?.busy) return;
    if (!confirmed) {
      ruleDiscard.focus();
      return;
    }
    paintLocalRule();
    ruleStatus.textContent = "Unsaved changes discarded. The saved draft is unchanged.";
    ruleText.focus();
  });
  ruleSave.addEventListener("click", () => {
    if (!canEditRule()) return;
    if (!localMode) { void saveWorkspaceRule(ruleDraft()); return; }
    const next = { ...localRules, [editingRule]: ruleDraft() };
    try {
      if (!ruleStorageReady || localStorage.getItem(LOCAL_RULES_KEY) !== ruleBaseline) {
        ruleStatus.textContent = "Couldn’t save safely. Copy your draft before reloading to check stored rules.";
        return;
      }
      const saved = JSON.stringify(next);
      localStorage.setItem(LOCAL_RULES_KEY, saved);
      localRules = next;
      ruleBaseline = saved;
      ruleStatus.textContent = "Rule draft saved in this browser.";
      paintRuleDiscard();
      document.dispatchEvent(new Event("wa-rules-change"));
    } catch {
      ruleStatus.textContent = "Couldn’t save the draft. Your text is still here.";
    }
  });
  ruleForm.addEventListener("submit", e => {
    e.preventDefault();
    if (!canEditRule()) return;
    const rule = ruleDraft();
    if (rule.paused) showRuleResult("This rule is paused. Nothing would run for this event.");
    else if (ruleConversation()?.humanTakeover) {
      showRuleResult("This conversation is under human takeover. The rule would not run.");
    } else if (!rule.reply.trim()) showRuleResult("Write a reply to preview this rule.");
    else if (editingRule === "keyword" && !rule.keyword.trim()) showRuleResult("Enter the keyword this message should contain.");
    else if (editingRule === "keyword" && !ruleSample.value.toLowerCase().includes(rule.keyword.trim().toLowerCase())) {
      showRuleResult("No keyword match. This message wouldn’t trigger the rule.");
    } else showRuleResult("Preview only, nothing sent: " + rule.reply);
  });

  function syncLocalButton() {
    setRuleView(localMode ? "local" : null);
    $("wa-inbox-title").textContent = "Conversations";
    $("wa-inbox-sub").textContent = "Assign, take over and reply from your WhatsApp Business number.";
    localBtn.textContent = localMode ? "Workspace inbox" : "This device";
    localBtn.setAttribute("aria-pressed", String(localMode));
  }

  function loadLocalThreads() {
    try {
      const saved = JSON.parse(localStorage.getItem(LOCAL_KEY) || "null");
      if (Array.isArray(saved)) return saved;
    } catch {}
    return [
      {
        id: "local-demo-1",
        displayName: "Sample inquiry (Brand lead)",
        phone: "+92 300 0000000",
        assignee: "",
        humanTakeover: false,
        resolved: false,
        unreadCount: 1,
        lastMessageAt: new Date().toISOString(),
        whisperNotes: [],
        messages: [
          {
            id: "lm1",
            conversationId: "local-demo-1",
            direction: "inbound",
            kind: "text",
            body: "Hi, saw your reel. Can you share pricing for monthly content management?",
            status: "received",
            timestamp: new Date(Date.now() - 1800000).toISOString()
          }
        ]
      }
    ];
  }
  function saveLocalThreads(items) {
    try {
      const raw = JSON.stringify(items.slice(0, MAX_LOCAL_THREADS));
      localStorage.setItem(LOCAL_KEY, raw);
      window.recordBackupBaselineKey?.(LOCAL_KEY, raw);
      return true;
    } catch {
      return false;
    }
  }
  const contactPayload = row => ({ name: name(row), phone: row.phone || "", channel: "WhatsApp Business", source: "WhatsApp Inbox",
    utmSource: "whatsapp", tags: ["whatsapp"] });
  const savedContact = row => row && window.OmniContacts?.createFinder?.()(contactPayload(row)) || null;
  // The badge always means the same thing: messages nobody has read yet.
  function updateNavBadge() {
    const navBadge = $("nav-whatsapp");
    if (!navBadge) return;
    const openUnread = rows.reduce((sum, r) => {
      if (!r || isRowResolved(r)) return sum;
      const u = Number(r.unreadCount);
      return sum + (Number.isSafeInteger(u) && u > 0 ? u : 0);
    }, 0);
    const label = openUnread > 0 ? openUnread + " unread" : "";
    if (typeof setCount === "function") setCount("nav-whatsapp", label);
    else navBadge.textContent = label;
    if (typeof paintNotifBadge === "function") paintNotifBadge();
  }

  function saveLocalThreadChange(row, changes) {
    const index = rows.indexOf(row);
    if (index < 0 || index >= MAX_LOCAL_THREADS) return false;
    const staged = rows.slice();
    staged[index] = { ...row, ...changes };
    if (!saveLocalThreads(staged)) return false;
    Object.assign(row, changes);
    return true;
  }

  function paintReplySaveError(message = "") {
    draftSaveError.hidden = !message;
    draftSaveError.textContent = message;
  }

  function getThreadMessages(row) {
    if (!row) return null;
    if (localMode) return Array.isArray(row.messages) ? row.messages : [];
    return messagesCache.has(row.id) ? messagesCache.get(row.id) : null;
  }

  function computeCsw(row, explicitMessages = null) {
    const messages = explicitMessages !== null ? explicitMessages : getThreadMessages(row);
    const now = Date.now();
    let lastInboundMs = -Infinity;
    if (Array.isArray(messages)) {
      for (const m of messages) {
        if (m?.direction !== "inbound" || m.conversationId !== row.id) continue;
        // The companion returns ISO timestamps. An offset-less, future or invalid timestamp
        // cannot establish a customer window. An outgoing message never restarts it.
        const ms = typeof m.timestamp === "string" && /T.*(?:Z|[+-]\d\d:\d\d)$/i.test(m.timestamp)
          ? Date.parse(m.timestamp) : NaN;
        if (!Number.isFinite(ms) || ms > now) {
          lastInboundMs = NaN;
          break;
        }
        lastInboundMs = Math.max(lastInboundMs, ms);
      }
    }
    if (!Number.isFinite(lastInboundMs)) {
      return {
        state: "unknown",
        remainingMs: null,
        shortLabel: "",
        pillLabel: Array.isArray(messages) ? "24h window unverified" : "24h window · Open thread to check",
        pillCls: ""
      };
    }

    const remainingMs = lastInboundMs + CSW_WINDOW_MS - now;
    if (remainingMs > 0) {
      const totalMinutes = Math.ceil(remainingMs / 60000);
      const hours = Math.floor(totalMinutes / 60);
      const minutes = totalMinutes % 60;
      const clock = hours > 0
        ? hours + "h " + String(minutes).padStart(2, "0") + "m"
        : (totalMinutes > 0 ? totalMinutes + "m" : "<1m");
      const expiring = remainingMs <= CSW_WARN_MS;
      return {
        state: expiring ? "expiring" : "open",
        remainingMs,
        shortLabel: "24h · " + clock,
        pillLabel: "24h window: " + clock + " left" + (localMode ? "" : ""),
        pillCls: expiring ? "is-expiring" : "is-open"
      };
    }

    return {
      state: "closed",
      remainingMs: 0,
      shortLabel: "24h closed",
      pillLabel: "24h window closed · Template needed" + (localMode ? "" : ""),
      pillCls: "is-closed"
    };
  }

  function populateTemplateSelect() {
    const prev = tplSel.value;
    tplSel.replaceChildren();
    const freeOpt = document.createElement("option");
    freeOpt.value = "";
    freeOpt.textContent = "Regular reply (24h window)";
    tplSel.append(freeOpt);

    const seenNames = new Set();
    for (const item of savedReplies) {
      if (!item.templateName || seenNames.has(item.templateName)) continue;
      seenNames.add(item.templateName);
      const opt = document.createElement("option");
      opt.value = item.templateName;
      opt.textContent = "Template: " + item.title + " (draft only)";
      tplSel.append(opt);
    }
    tplSel.value = seenNames.has(prev) ? prev : "";
  }

  function renderSavedReplies() {
    populateTemplateSelect();
    srCount.textContent = "(" + savedReplies.length + ")";
    srRestoreBtn.hidden = savedReplies.length > 0;
    srList.replaceChildren();

    if (!savedReplies.length) {
      const empty = node("div", "No saved replies yet. Add a snippet above or restore defaults.", "empty");
      srList.append(empty);
      return;
    }

    const frag = document.createDocumentFragment();
    for (const item of savedReplies) {
      const rowEl = node("div", null, "item");
      const main = node("div", null, "main");
      const titleLine = node("div", null, "title");
      titleLine.append(node("span", item.title));
      if (item.templateName) {
        titleLine.append(node("span", "Template: " + item.templateName, "mod-badge"));
      }
      main.append(titleLine, node("div", item.body, "desc"));

      const acts = node("div", null, "acts");
      const insertBtn = node("button", "Insert", "ghost small");
      insertBtn.type = "button";
      insertBtn.dataset.srInsert = item.id;
      insertBtn.setAttribute("aria-label", "Insert saved reply " + item.title);
      const delBtn = node("button", "Delete", "plain");
      delBtn.type = "button";
      delBtn.dataset.srDelete = item.id;
      delBtn.setAttribute("aria-label", "Delete saved reply " + item.title);

      acts.append(insertBtn, delBtn);
      rowEl.append(main, acts);
      frag.append(rowEl);
    }
    srList.append(frag);
  }

  // The companion does not attest to approved templates, customer opt-in or owner approval.
  // A saved snippet is therefore a draft, not authorization for a template request.
  function currentThread(row) {
    return loadedThread && loadedThread.row === row && loadedThread.path === route() &&
      authorized(loadedThread.auth);
  }

  function paintReplyGuard() {
    const row = rows.find(r => r.id === selected);
    const csw = computeCsw(row);
    let reason = "";
    if (tplSel.value) {
      reason = localMode
        ? "Template preview only. A saved snippet does not verify Meta approval."
        : "Save this template as a draft. Approval and opt-in are unverified here. Approved templates may have fees.";
    } else if (csw.state === "closed") {
      reason = "The 24-hour reply window closed. Wait for a new customer message or use an approved template through your provider.";
    } else if (csw.state === "unknown") {
      reason = "We cannot verify the last customer message. Refresh the conversation or save a draft.";
    }
    if (!localMode && !currentThread(row)) {
      reason = "Open the conversation again to verify workspace access and the reply window.";
    }
    const key = route() + "/" + selected;
    const busy = !localMode && replyPending(key);
    sendButton.disabled = !row || (!localMode && (!!reason || busy));
    sendButton.textContent = localMode ? "Save reply" : busy ? "Sending…" : "Send reply";
    billingGuard.hidden = !reason;
    billingGuard.textContent = reason;
    return !sendButton.disabled;
  }

  function paintCswPill() {
    if (!selected) {
      cswPill.hidden = true;
      return;
    }
    const row = rows.find(r => r.id === selected);
    const csw = computeCsw(row);
    cswPill.hidden = false;
    cswPill.textContent = csw.pillLabel;
    cswPill.className = "wa-csw-pill" + (csw.pillCls ? " " + csw.pillCls : "");
  }

  function getCurrentUserLabels() {
    const mine = new Set();
    const email = typeof backend === "object" && backend.email ? String(backend.email).trim().toLowerCase() : "";
    if (email) {
      mine.add(email);
      const localPart = email.split("@")[0];
      if (localPart) mine.add(localPart);
    } else {
      mine.add("owner");
    }
    try {
      const emps = JSON.parse(localStorage.getItem("sm-assignees") || "[]");
      if (Array.isArray(emps)) {
        const named = emps.filter(e => e && typeof e.name === "string" && e.name.trim());
        for (const e of named) {
          const empEmail = typeof e.email === "string" ? e.email.trim().toLowerCase() : "";
          const empRole = typeof e.role === "string" ? e.role.trim().toLowerCase() : "";
          if (email && empEmail && empEmail === email) mine.add(e.name.trim().toLowerCase());
          if (!email && (empRole === "owner" || empRole === "admin" || named.length === 1)) {
            mine.add(e.name.trim().toLowerCase());
          }
        }
      }
    } catch {}
    return mine;
  }

  function isAssignedToMe(row) {
    if (!localMode) return row?.assigneeState === "active" &&
      Boolean(assignees?.some(m => m.isMe && m.id === row.assigneeMemberId));
    const assignee = String(row?.assignee || "").trim().toLowerCase();
    return Boolean(assignee) && getCurrentUserLabels().has(assignee);
  }

  function matchesTriage(row, filterId) {
    const resolved = isRowResolved(row);
    if (filterId === "resolved") return resolved;
    if (filterId === "unread") return !resolved && Number(row.unreadCount) > 0;
    if (filterId === "mine") return !resolved && isAssignedToMe(row);
    if (filterId === "unassigned") return !resolved && !String(row.assignee || "").trim();
    return true;
  }

  const phonePattern = /^\+?[\d\s().-]+$/;
  function matchesSearch(row, q) {
    if (!q) return true;
    const needle = q.toLowerCase();
    // Normalize only phone queries so mixed text still searches literally.
    if (phonePattern.test(q)) {
      const digits = q.replace(/\D/g, "");
      if (digits && row.phone && String(row.phone).replace(/\D/g, "").includes(digits)) return true;
      // The local “Customer name or number” prompt stores either value as displayName.
      const label = name(row);
      if (digits && phonePattern.test(label) && String(label).replace(/\D/g, "").includes(digits)) return true;
    }
    const parts = [name(row), row.phone || "", row.assignee || "", row.id || ""];
    const msgs = getThreadMessages(row);
    if (Array.isArray(msgs)) {
      for (const m of msgs) {
        if (m && typeof m.body === "string") parts.push(m.body);
      }
    }
    if (localMode) for (const n of getWhisperNotes(row)) parts.push(n.text);
    return parts.join("\n").toLowerCase().includes(needle);
  }

  function syncTriageUI() {
    const counts = {};
    for (const f of TRIAGE_FILTERS) counts[f.id] = 0;
    for (const row of rows) {
      for (const f of TRIAGE_FILTERS) {
        if (matchesTriage(row, f.id)) counts[f.id] += 1;
      }
    }
    for (const btn of triageButtonsWrap.querySelectorAll(".wa-triage-btn")) {
      const fid = btn.dataset.triage;
      const active = fid === triageFilter;
      btn.setAttribute("aria-pressed", String(active));
      btn.classList.toggle("is-active", active);
      const countEl = btn.querySelector("[data-triage-count]");
      if (countEl) countEl.textContent = String(counts[fid] || 0);
    }
  }

  function fillAssigneeOptions(currentVal = "") {
    if (!localMode) {
      assignSel.replaceChildren();
      const ready = Array.isArray(assignees);
      const current = activeMeta.assigneeMemberId;
      assignSel.disabled = !ready || !assignmentThreadReady || assignRequest?.epoch === epoch;
      const unavailable = currentVal && !assignees?.some(m => m.id === current);
      assignSel.append(new Option(ready ? "Unassigned" : "Refresh inbox for teammates", ""));
      if (unavailable) {
        const legacy = new Option(currentVal + (current ? " (inactive)" : " (previous assignment)"), "previous");
        legacy.disabled = true;
        assignSel.append(legacy);
      }
      for (const member of assignees || []) {
        assignSel.append(new Option(member.label + (member.isMe ? " (you)" : ""), String(member.id)));
      }
      assignSel.value = unavailable ? "previous" : (current ? String(current) : "");
      return;
    }
    assignSel.disabled = false;
    const names = new Set();
    try {
      const emps = JSON.parse(localStorage.getItem("sm-assignees") || "[]");
      if (Array.isArray(emps)) emps.forEach(e => { if (e && e.name) names.add(e.name); });
    } catch {}
    if (typeof backend === "object" && backend.email) names.add(backend.email);
    if (currentVal) names.add(currentVal);
    if (!names.size) { names.add("Owner"); names.add("Support lead"); }
    assignSel.replaceChildren();
    const blank = document.createElement("option");
    blank.value = ""; blank.textContent = "Unassigned";
    assignSel.append(blank);
    for (const n of names) {
      const o = document.createElement("option");
      o.value = n; o.textContent = n;
      assignSel.append(o);
    }
    assignSel.value = currentVal || "";
  }

  function showTakeoverError(message = "") {
    takeoverError.hidden = !message;
    takeoverError.textContent = message;
  }

  function setNoteStatus(text = "", invalid = false) {
    whisperStatus.textContent = text;
    whisperStatus.hidden = !text;
    if (invalid) whisperInput.setAttribute("aria-invalid", "true");
    else whisperInput.removeAttribute("aria-invalid");
  }

  function parseTeamNotes(data) {
    return Array.isArray(data?.teamNotes) && data.teamNotes.length <= 50 && data.teamNotes.every(n =>
      Number.isSafeInteger(n?.id) && n.id > 0 && typeof n.author === "string" && typeof n.text === "string"
      && n.text.length > 0 && n.text.length <= 1000 && Number.isFinite(Date.parse(n.createdAt))
      && typeof n.canRemove === "boolean") ? data.teamNotes : null;
  }

  const noteThreadOpen = opened => opened && opened === loadedThread && !localMode && authorized(opened.auth)
    && selected === opened.row.id && rows.includes(opened.row) && opened.path === route();

  const noteKey = opened => JSON.stringify([opened.auth.url, opened.auth.token, opened.path, opened.row.id]);

  function paintNoteAccess() {
    const opened = loadedThread;
    const supported = noteThreadOpen(opened) && Array.isArray(opened.notes);
    const busy = supported && pendingNotes.has(noteKey(opened));
    whisperInput.disabled = !localMode && !supported;
    whisperAddBtn.disabled = !localMode && (!supported || busy);
    if (busy) whisperBox.setAttribute("aria-busy", "true");
    else whisperBox.removeAttribute("aria-busy");
    if (!localMode && !supported) setNoteStatus(opened
      ? "Shared notes aren’t available on this server. Nothing from the browser is uploaded."
      : "Open a conversation to load its shared notes.");
  }

  function paintThreadBar() {
    paintRuleContext();
    const contactRow = rows.find(row => row.id === selected);
    logContactBtn.hidden = !contactRow || !(localMode || currentThread(contactRow));
    logContactBtn.textContent = !logContactBtn.hidden && savedContact(contactRow) ? "View contact" : "Save to Contacts";
    if (!selected) {
      threadBar.hidden = true;
      replyForm.hidden = true;
      whisperBox.hidden = true;
      savedRepliesBox.hidden = true;
      cswPill.hidden = true;
      resolvedBadge.hidden = true;
      billingGuard.hidden = true;
      return;
    }
    threadBar.hidden = false;
    replyForm.hidden = false;
    whisperBox.hidden = false;
    savedRepliesBox.hidden = false;
    fillAssigneeOptions(activeMeta.assignee);
    if (localMode) {
      botBadge.textContent = activeMeta.humanTakeover ? "Takeover on" : "No live automation";
      botBadge.className = "meta-text";
      takeoverBtn.textContent = activeMeta.humanTakeover ? "End takeover" : "Take over";
    } else {
      botBadge.textContent = activeMeta.humanTakeover ? "Human handling · Bot paused" : "Not paused for this conversation";
      botBadge.className = activeMeta.humanTakeover ? "mod-badge warn" : "mod-badge ok";
      takeoverBtn.textContent = activeMeta.humanTakeover ? "Resume automation" : "Take over";
    }
    resolvedBadge.hidden = !activeMeta.resolved;
    resolvedBadge.className = "mod-badge ok";
    takeoverBtn.setAttribute("aria-pressed", String(activeMeta.humanTakeover));
    resolveBtn.textContent = activeMeta.resolved ? "Reopen" : "Resolve";
    resolveBtn.setAttribute("aria-pressed", String(activeMeta.resolved));
    whisperScope.textContent = localMode
      ? "Saved in this browser only. Never sent to the customer."
      : "Visible to teammates with inbox access. Never sent to the customer.";
    paintNoteAccess();
    replyHint.textContent = localMode
      ? "These replies stay on this device and aren't sent on WhatsApp"
      : "The companion reports the reply status. Replies saved in this browser are not sent.";
    paintCswPill();
    paintReplyGuard();
  }

  function startCswTicker() {
    stopCswTicker();
    cswTimer = window.setInterval(() => {
      if (!readerActive() || grid.hidden) return;
      if (selected) {
        paintCswPill();
        paintReplyGuard();
      }
      renderConversationList();
    }, 60000);
  }
  function stopCswTicker() {
    if (cswTimer) {
      clearInterval(cswTimer);
      cswTimer = 0;
    }
  }

  const composerDock = $("wa-composer-dock"), composerTabs = $("wa-composer-tabs"), threadAva = $("wa-thread-ava");
  function initialsFor(labelText) {
    const parts = String(labelText || "WA").trim().split(/\s+/).filter(Boolean);
    return (parts.length >= 2 ? parts[0][0] + parts[1][0] : (parts[0] || "WA").slice(0, 2)).toUpperCase();
  }
  function setComposerMode(mode) {
    const m = ["reply", "note", "saved"].includes(mode) ? mode : "reply";
    if (composerDock) composerDock.dataset.waComposerMode = m;
    if (composerTabs) {
      for (const b of composerTabs.querySelectorAll("[data-wa-cmode]")) {
        b.setAttribute("aria-selected", String(b.dataset.waCmode === m));
      }
    }
    const noteDet = $("wa-note-tools"), replyDet = $("wa-reply-tools");
    if (noteDet) noteDet.open = m === "note";
    if (replyDet) replyDet.open = m === "saved";
    if (m === "note") $("wa-whisper-input")?.focus();
    else if (m === "reply" && selected) $("wa-reply-text")?.focus();
  }
  composerTabs?.addEventListener("click", e => {
    const b = e.target instanceof Element ? e.target.closest("[data-wa-cmode]") : null;
    if (b) setComposerMode(b.dataset.waCmode);
  });
  function syncWaThreadAttr() {
    const isOpen = reader.dataset.threadView === "open";
    if (page) page.dataset.waThreadOpen = String(isOpen);
  }
  $("wa-reply-text")?.addEventListener("keydown", e => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      const sendBtnEl = $("wa-reply-send-btn");
      if (sendBtnEl && !sendBtnEl.disabled) {
        e.preventDefault();
        $("wa-reply-form")?.requestSubmit();
      }
    }
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && !document.querySelector("dialog[open]") && page?.classList.contains("active") && reader.dataset.threadView === "open") {
      delete reader.dataset.threadView;
      syncWaThreadAttr();
    }
  });
  function resetThread(message = "Select a conversation") {
    delete reader.dataset.threadView;
    syncWaThreadAttr();
    setComposerMode("reply");
    for (const id of ["wa-thread-more", "wa-note-tools", "wa-reply-tools"]) $(id).open = false;
    threadEpoch++;
    loadedThread = null;
    paintHistory(null);
    selected = "";
    activeMeta = { assignee: "", humanTakeover: false, resolved: false };
    thread.replaceChildren();
    title.textContent = "Conversation";
    if (threadAva) threadAva.textContent = "WA";
    threadState.textContent = message;
    whisperInput.value = "";
    setNoteStatus();
    replyText.value = "";
    tplSel.value = "";
    paintReplySaveError();
    showTakeoverError();
    paintThreadBar();
  }
  function clear() {
    clearWorkspaceRuleView();
    stopLiveInbox();
    stopCswTicker();
    rows = [];
    messagesCache.clear();
    list.replaceChildren();
    resetThread();
    grid.hidden = true;
    meterWrap.hidden = true;
    triageBar.hidden = true;
  }
  function leave() {
    epoch++;
    localMode = false;
    noteRetries.clear();
    replyRetries.clear();
    pendingNotes.clear();
    triageFilter = "all";
    searchQuery = "";
    searchInput.value = "";
    syncLocalButton();
    clear();
    setInboxError("");
    setInboxEmpty(false);
    reader.removeAttribute("aria-busy");
    picker.replaceChildren();
    label.hidden = refresh.hidden = signin.hidden = newLocalBtn.hidden = true;
    status.textContent = "";
  }
  function report(error) {
    if (error?.status === 403) return "You don’t have access to this WhatsApp inbox.";
    if (error?.status === 503 && error.code === "whatsapp_unavailable") return "WhatsApp Inbox isn’t connected to this workspace.";
    if (error?.status === 502 && error.code === "whatsapp_unreachable") return "The WhatsApp service didn’t return the inbox.";
    if (error?.status === 404) return "WhatsApp Inbox isn't available on this server.";
    return "Couldn’t load the WhatsApp inbox. Check your connection and refresh.";
  }
  function mark() {
    for (const button of list.querySelectorAll("button[data-conversation]")) {
      if (button.dataset.conversation === selected) button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
    }
  }

  function renderMessages(messages, convId = selected) {
    thread.replaceChildren();
    const row = rows.find(r => r.id === convId);
    const notes = row ? getWhisperNotes(row) : [];
    const timeline = [];
    for (const m of messages) {
      timeline.push({ kind: "msg", ts: Date.parse(m.timestamp || 0) || 0, data: m });
    }
    for (const n of notes) {
      timeline.push({ kind: "note", ts: Date.parse(n.createdAt || 0) || 0, data: n });
    }
    timeline.sort((a, b) => a.ts - b.ts);

    threadState.textContent = timeline.length ? "" : "No messages in this conversation yet";
    const parts = document.createDocumentFragment();
    for (const entry of timeline) {
      if (entry.kind === "note") {
        const n = entry.data;
        const item = node("li", null, "wa-whisper-note");
        const head = node("div", null, "wa-reply-row");
        const metaText = [
          "Internal note (not sent to customer)",
          n.author,
          date(n.createdAt)
        ].filter(Boolean).join(" · ");
        head.append(node("span", metaText, "wa-inbox-message-meta"));
        const delBtn = node("button", "Remove", "plain");
        delBtn.type = "button";
        delBtn.dataset.whisperDel = n.id;
        delBtn.setAttribute("aria-label", "Remove internal note");
        if (localMode || n.canRemove) head.append(delBtn);
        item.append(head, node("p", n.text));
        parts.append(item);
        continue;
      }

      const m = entry.data;
      const item = node("li", null, m.direction === "outbound" ? "wa-msg-out" : "wa-msg-in");
      const sender = m.direction === "outbound" ? "Your team" : "Customer";
      const tplLabel = m.templateName ? "Template: " + m.templateName : "";
      const receiptLabel = receipts[m.status] || m.status;
      if (m.kind && m.kind !== "text") item.append(node("p", (kinds[m.kind] || "Attachment") + " · Can't preview here"));
      if (typeof m.body === "string" && m.body) item.append(node("p", m.body, "wa-msg-body"));
      item.append(node("p", [sender, tplLabel, date(m.timestamp), receiptLabel].filter(Boolean).join(" · "), "wa-inbox-message-meta"));
      parts.append(item);
    }
    thread.append(parts);
    thread.scrollTop = thread.scrollHeight;
  }

  function renderConversationList() {
    syncTriageUI();
    list.replaceChildren();
    const visible = rows.filter(row => matchesTriage(row, triageFilter) && matchesSearch(row, searchQuery));

    if (!visible.length) {
      updateNavBadge();
      const emptyLi = node("li");
      const emptyBox = node("div", null, "empty");
      emptyBox.append(node("p", rows.length ? "No conversations match your filter or search" : "No conversations yet"));
      if (rows.length && (triageFilter !== "all" || searchQuery)) {
        const resetBtn = node("button", "Clear filters", "ghost small mt3");
        resetBtn.type = "button";
        resetBtn.addEventListener("click", () => {
          triageFilter = "all";
          searchQuery = "";
          searchInput.value = "";
          renderConversationList();
        });
        emptyBox.append(resetBtn);
      }
      emptyLi.append(emptyBox);
      list.append(emptyLi);
      return;
    }

    const parts = document.createDocumentFragment();
    for (const row of visible) {
      const item = node("li"), button = node("button", null, "ghost wa-conv-row");
      button.type = "button";
      button.dataset.conversation = row.id;
      const display = name(row);
      const n = Number(row.unreadCount);
      const unread = !isRowResolved(row) && Number.isSafeInteger(n) && n > 0;
      if (unread) button.classList.add("unread");
      button.append(node("span", initialsFor(display), "wa-row-ava"));
      const main = node("span", null, "wa-row-main");
      const top = node("span", null, "wa-row-top");
      top.append(node("strong", display));
      const when = date(row.lastMessageAt);
      if (when) top.append(node("span", when, "wa-row-when"));
      main.append(top);
      const lastMsg = Array.isArray(row.messages) && row.messages.length ? row.messages[row.messages.length - 1] : null;
      if (lastMsg && typeof lastMsg.body === "string" && lastMsg.body.trim()) {
        main.append(node("span", (lastMsg.direction === "outbound" ? "You: " : "") + lastMsg.body.trim(), "wa-row-preview"));
      }
      const chips = node("span", null, "wa-row-chips");
      if (unread) chips.append(node("span", n + " unread", "wa-chip-pill unread"));
      if (isRowResolved(row)) chips.append(node("span", "Resolved", "wa-chip-pill ok"));
      if (row.assignee) chips.append(node("span", "Assigned: " + row.assignee +
        (row.assigneeState === "inactive" ? " (inactive)" : ""), "wa-chip-pill"));
      if (row.humanTakeover) chips.append(node("span", localMode ? "Takeover" : "Human takeover", "wa-chip-pill warn"));
      const csw = computeCsw(row);
      if (csw.state === "closed" && csw.shortLabel) chips.append(node("span", csw.shortLabel, "wa-chip-pill danger"));
      const noteCount = localMode ? getWhisperNotes(row).length : 0;
      if (noteCount > 0) chips.append(node("span", noteCount + (noteCount === 1 ? " note" : " notes"), "wa-chip-pill"));
      if (chips.childNodes.length) main.append(chips);
      button.append(main);
      button.addEventListener("click", () => showThread(row, true));
      item.append(button);
      parts.append(item);
    }
    list.append(parts);
    updateNavBadge();
    mark();
  }

  $("wa-back-to-list").addEventListener("click", () => {
    delete reader.dataset.threadView;
    syncWaThreadAttr();
    const previousRow = [...list.querySelectorAll("button[data-conversation]")]
      .find(button => button.dataset.conversation === selected);
    (previousRow || searchInput).focus();
  });

  async function showThread(row, focus = false) {
    if (!idOk(row.id) || !rows.includes(row)) return;
    const switched = selected !== row.id;
    if (focus && switched && selected) {
      const prior = selected, ctx = auth(), visit = epoch;
      const currentRow = rows.find(item => item.id === prior);
      const saved = localMode ? currentRow?.draft : loadServerDrafts()[draftKey(prior)];
      const dirtyReply = replyText.value.trim() !== (saved?.body || "") ||
        (Boolean(replyText.value.trim()) && tplSel.value !== (saved?.templateName || ""));
      if (dirtyReply || whisperInput.value.trim()) {
        const discard = await askConfirm("Switch conversations and discard the unsaved text? Save your draft first to keep it.",
          { safeDefault: true, okLabel: "Discard and switch" });
        if (!discard || visit !== epoch || selected !== prior || !readerActive() ||
            (!localMode && !authorized(ctx)) || !rows.includes(row)) return;
      }
    }
    if (focus && !switched && !reader.dataset.threadView && (localMode || loadedThread)) {
      reader.dataset.threadView = "open";
      syncWaThreadAttr();
      title.focus({ preventScroll: true });
      title.scrollIntoView({ block: "nearest" });
      return; // Preserve the in-place composer instead of reloading it.
    }
    if (focus) {
      reader.dataset.threadView = "open";
      syncWaThreadAttr();
    }
    selected = row.id;
    if (switched) {
      setComposerMode("reply");
      for (const id of ["wa-thread-more", "wa-note-tools", "wa-reply-tools"]) $(id).open = false;
      tplSel.value = "";
      whisperInput.value = "";
      setNoteStatus();
      showTakeoverError();
      paintReplySaveError();
    }
    mark();
    title.textContent = name(row);
    if (threadAva) threadAva.textContent = initialsFor(name(row));
    if (focus) { title.focus({ preventScroll: true }); title.scrollIntoView({ block: "nearest" }); }
    const resolved = isRowResolved(row);
    if (localMode) {
      if (switched) {
        replyText.value = typeof row.draft?.body === "string" ? row.draft.body : "";
        tplSel.value = row.draft?.templateName || "";
      }
      if (focus && row.unreadCount) {
        row.unreadCount = 0;
        saveLocalThreads(rows);
        renderConversationList();
      }
      activeMeta = {
        assignee: row.assignee || "",
        humanTakeover: Boolean(row.humanTakeover),
        resolved
      };
      renderMessages(Array.isArray(row.messages) ? row.messages : [], row.id);
      paintThreadBar();
      return;
    }
    const ctx = auth(), seq = ++threadEpoch, path = route() + "/" + encodeURIComponent(row.id);
    thread.replaceChildren();
    loadedThread = null;
    paintHistory(null);
    messagesCache.delete(row.id);
    threadState.textContent = "Loading conversation…";
    assignmentThreadReady = false;
    activeMeta = {
      assignee: row.assignee || "",
      assigneeMemberId: row.assigneeMemberId || null,
      assigneeState: row.assigneeState || null,
      humanTakeover: Boolean(row.humanTakeover),
      resolved
    };
    const draft = loadServerDrafts()[draftKey(row.id)];
    replyText.value = typeof draft?.body === "string" ? draft.body : "";
    if (draft?.templateName && typeof draft.templateName === "string" &&
        !Array.from(tplSel.options).some(option => option.value === draft.templateName)) {
      tplSel.add(new Option("Saved template (draft only)", draft.templateName));
    }
    tplSel.value = draft?.templateName || "";
    replyLoadedRevision = replyEditRevision;
    paintThreadBar();
    try {
      const data = await beFetch(path + "?include=team-notes");
      if (seq !== threadEpoch || !authorized(ctx) || selected !== row.id) return;
      if (!Array.isArray(data.messages)) throw new Error("Inbox response unavailable");
      const messages = data.messages.filter(m => m?.conversationId === row.id);
      messagesCache.set(row.id, messages);
      loadedThread = { row, auth: ctx, path: route(), notes: parseTeamNotes(data), nextCursor: historyCursor(data.nextCursor) };
      paintHistory(loadedThread);
      setNoteStatus();
      if (data.meta) {
        const nextTakeover = typeof data.meta.humanTakeover === "boolean"
          ? data.meta.humanTakeover
          : Boolean(row.humanTakeover ?? row.botMuted);
        row.humanTakeover = row.botMuted = nextTakeover;
        activeMeta = {
          assignee: data.meta.assignee || "",
          assigneeMemberId: data.meta.assigneeMemberId || null,
          assigneeState: data.meta.assigneeState || null,
          humanTakeover: nextTakeover,
          resolved: isRowResolved(row)
        };
      }
      renderMessages(messages, row.id);
      assignmentThreadReady = true;
      paintThreadBar();
      renderConversationList();
    } catch (error) {
      if (seq !== threadEpoch || !authorized(ctx) || selected !== row.id) return;
      if (error?.status === 403 || error?.status === 503) {
        clear();
        status.textContent = report(error);
        return;
      }
      resetThread(error?.status === 404 ? "This conversation isn't available anymore. Refresh the inbox to update the list." :
        "Couldn't load this conversation. Try opening it again.");
      mark();
    }
  }

  // Poll only a successfully opened, visible workspace. Never use the
  // full load path here: it replaces the thread, reply and internal note draft.
  async function writeInbox(path, options) {
    inboxWriteSeq++;
    inboxWrites++;
    try { return await beFetch(path, options); }
    finally { inboxWrites--; }
  }
  function stopLiveInbox() {
    clearTimeout(liveTimer);
    liveTimer = 0;
    liveInbox = null;
    paintListHistory(null);
  }
  const liveCurrent = scope => scope && scope === liveInbox && !localMode &&
    scope.seq === epoch && scope.path === route() && authorized(scope.ctx);

  function scheduleLiveInbox() {
    clearTimeout(liveTimer);
    liveTimer = 0;
    const scope = liveInbox;
    if (liveCurrent(scope) && !scope.busy && document.visibilityState === "visible") {
      liveTimer = setTimeout(() => void updateLiveInbox(scope), scope.delay);
    }
  }
  document.addEventListener("visibilitychange", () => {
    liveVisit++;
    scheduleLiveInbox();
  });
  function refreshInbox(restore = "") {
    if (liveCurrent(liveInbox)) return updateLiveInbox(liveInbox, true);
    if (reader.getAttribute("aria-busy") !== "true") return picker.value && !localMode ? fetchList(restore) : enter();
  }
  function paintLiveRows(open, messages) {
    const focused = document.activeElement;
    const conversation = list.contains(focused) ? focused.dataset.conversation : null;
    const note = messages && thread.contains(focused) ? focused.dataset.whisperDel : null;
    const [x, y, listY, threadY] = [window.scrollX, window.scrollY, list.scrollTop, thread.scrollTop];
    if (messages) renderMessages(messages, open.row.id);
    renderConversationList();
    const restore = (parent, name, id, fallback) => {
      ([...parent.querySelectorAll("button")].find(b => b.dataset[name] === id) || fallback).focus({ preventScroll: true });
    };
    if (conversation) restore(list, "conversation", conversation, searchInput);
    if (note) restore(thread, "whisperDel", note, title);
    list.scrollTop = listY;
    thread.scrollTop = threadY;
    if (window.scrollX !== x || window.scrollY !== y) window.scrollTo(x, y);
  }
  async function updateLiveInbox(scope, manual = false) {
    if (!liveCurrent(scope) || scope.busy || document.visibilityState !== "visible") return;
    if (inboxWrites || scope.listBusy || loadedThread?.historyBusy || (selected && !currentThread(loadedThread?.row))) return scheduleLiveInbox();
    clearTimeout(liveTimer);
    scope.busy = true;
    const { path } = scope;
    const open = loadedThread, view = threadEpoch, visit = liveVisit, write = inboxWriteSeq;
    const current = () => liveCurrent(scope) && view === threadEpoch && open === loadedThread &&
      visit === liveVisit && document.visibilityState === "visible" && write === inboxWriteSeq && !inboxWrites;
    const options = { quietRead: true, cache: "no-store", redirect: "error" };
    try {
      const data = await beFetch(path, options);
      if (!current()) return;
      if (!Array.isArray(data?.conversations) || data.conversations.some(r => !idOk(r?.id))) throw new Error("Inbox response unavailable");
      const next = data.conversations.slice(), before = JSON.stringify(rows);
      if (scope.listHistoryLoaded) {
        const newest = new Set(next.map(r => r.id));
        next.push(...rows.filter(r => !newest.has(r.id)));
      } else if (!scope.listBusy) {
        scope.listCursor = historyCursor(data.nextCursor);
        if (olderListButton.hidden === !!scope.listCursor) paintListHistory(scope);
      }
      const roster = validAssignees(data.assignees);
      let messages = null, metaChanged = JSON.stringify(assignees) !== JSON.stringify(roster);
      if (open) {
        const detail = await beFetch(path + "/" + encodeURIComponent(open.row.id) + "?include=team-notes", options);
        if (!current()) return;
        if (!Array.isArray(detail?.messages) || detail.messages.some(m => m?.conversationId !== open.row.id)) throw new Error("Inbox response unavailable");
        const index = next.findIndex(r => r.id === open.row.id), row = next[index];
        const notes = parseTeamNotes(detail);
        if (Array.isArray(open.notes) && !notes) throw new Error("Inbox response unavailable");
        const meta = { assignee: detail.meta?.assignee || "", assigneeMemberId: detail.meta?.assigneeMemberId || null,
          assigneeState: detail.meta?.assigneeState || null, resolved: isRowResolved(open.row),
          humanTakeover: Boolean(detail.meta?.humanTakeover ?? row?.humanTakeover ?? row?.botMuted ?? open.row.humanTakeover) };
        const latest = open.historyLoaded ? mergeThreadMessages(messagesCache.get(open.row.id) || [], detail.messages) : detail.messages;
        if (JSON.stringify(latest) !== JSON.stringify(getThreadMessages(open.row)) ||
            JSON.stringify(notes) !== JSON.stringify(open.notes)) messages = latest;
        messagesCache.set(open.row.id, latest);
        if (!open.historyLoaded && !open.historyBusy) {
          open.nextCursor = historyCursor(detail.nextCursor);
          if (olderButton.hidden === !!open.nextCursor) paintHistory(open);
        }
        open.notes = notes;
        Object.assign(open.row, row, meta, { botMuted: meta.humanTakeover });
        // Keep the chosen thread if it moved out of the bounded list, but only
        // after its own exact workspace read succeeded.
        if (index < 0) next.push(open.row);
        else next[index] = open.row;
        metaChanged ||= JSON.stringify(meta) !== JSON.stringify(activeMeta);
        activeMeta = meta;
      }
      rows = next;
      assignees = roster;
      if (rows.length) {
        const wasEmpty = grid.hidden;
        if (wasEmpty) {
          grid.hidden = meterWrap.hidden = triageBar.hidden = false;
          paintReplyContext();
          startCswTicker();
        }
        setInboxEmpty(false);
        if (wasEmpty || messages || before !== JSON.stringify(rows)) paintLiveRows(open, messages);
        if (open && metaChanged) paintThreadBar();
        else if (open) { paintCswPill(); paintReplyGuard(); }
        const count = rows.length + (rows.length === 1 ? " conversation" : " conversations") + (scope.listCursor ? " loaded" : "");
        if (status.textContent !== count) status.textContent = count;
      } else if (inboxEmptyBox.hidden) {
        grid.hidden = meterWrap.hidden = triageBar.hidden = true;
        paintLiveRows();
        paintEmptyWorkspaceInbox();
      }
      scope.delay = liveDelay;
    } catch (error) {
      // beFetch can clear the token before throwing for an expired session.
      // Clear only this old live view, never a replacement session or route.
      if (error?.status === 401 && !backend.token && scope === liveInbox &&
          scope.seq === epoch && scope.path === route() && scope.ctx.url === backend.url &&
          !localMode && readerActive()) {
        void enter();
        return;
      }
      if (liveCurrent(scope) && threadEpoch === view && ([401, 403].includes(error?.status) ||
          (error?.status === 404 && !open) || (error?.status === 503 && error.code === "whatsapp_unavailable"))) {
        clear();
        setInboxEmpty(false);
        status.textContent = report(error);
      } else if (!current()) {
        return;
      } else if (error?.status === 404 && open) {
        // A deleted thread must not accept another reply. Keep unsaved fields
        // for copying, but remove the stale conversation and stop refreshing it.
        stopLiveInbox();
        loadedThread = null;
        assignmentThreadReady = false;
        messagesCache.delete(open.row.id);
        rows = rows.filter(row => row.id !== open.row.id);
        paintLiveRows(null, null);
        status.textContent = "Conversation no longer available. Refresh to update the list.";
        thread.replaceChildren();
        threadState.textContent = "This conversation is no longer available. Copy unsaved text before reopening the inbox.";
        paintReplyGuard();
        threadBar.hidden = true;
        whisperAddBtn.disabled = assignSel.disabled = true;
        paintHistory(null);
      } else {
        scope.delay = Math.min(maxLiveDelay, scope.delay * 2);
        if (manual) notify("Couldn’t refresh the inbox. Your drafts are still here.");
      }
    } finally {
      scope.busy = false;
      if (scope === liveInbox) {
        if (scope.refreshAfterReply && document.visibilityState === "visible") {
          scope.refreshAfterReply = false;
          void updateLiveInbox(scope);
        } else {
          scheduleLiveInbox();
        }
      }
    }
  }
  const validAssignees = value => Array.isArray(value) ? value.filter(m =>
    Number.isSafeInteger(m?.id) && m.id > 0 && typeof m.label === "string") : null;
  function paintEmptyWorkspaceInbox() {
    status.textContent = "No WhatsApp conversations yet.";
    const canSetUp = canReviewWorkspaceSetup();
    setInboxEmpty(true, "No WhatsApp conversations yet", canSetUp
      ? "An empty inbox doesn’t verify your WhatsApp number. Review workspace setup, then use Refresh when you expect a new message."
      : "Ask a workspace owner to verify WhatsApp setup. Use Refresh when you expect a new message.",
      canSetUp ? "Review workspace setup" : "");
  }

  async function fetchList(restore = "") {
    localMode = false;
    newLocalBtn.hidden = true;
    const ctx = auth(), seq = ++epoch, path = route(), requestedWorkspace = picker.value;
    clear();
    setInboxError("");
    setInboxEmpty(false);
    assignees = null;
    reader.setAttribute("aria-busy", "true");
    status.textContent = "Loading WhatsApp inbox…";
    try {
      const data = await beFetch(path);
      if (seq !== epoch || !authorized(ctx) || picker.value !== requestedWorkspace) return;
      if (!Array.isArray(data.conversations)) throw new Error("Inbox response unavailable");
      assignees = validAssignees(data.assignees);
      rows = data.conversations.filter(r => r && idOk(r.id));
      liveInbox = { ctx, seq, path, delay: liveDelay, busy: false, listCursor: historyCursor(data.nextCursor) };
      paintListHistory(liveInbox);
      scheduleLiveInbox();
      enableWorkspaceRuleView(liveInbox);
      if (!rows.length) {
        paintEmptyWorkspaceInbox();
        return;
      }
      meterWrap.hidden = false;
      triageBar.hidden = false;
      grid.hidden = false;
      paintReplyContext();
      renderConversationList();
      startCswTicker();
      status.textContent = rows.length + (rows.length === 1 ? " conversation" : " conversations") + (liveInbox.listCursor ? " loaded" : "");
      const row = rows.find(x => x.id === restore);
      if (row) void showThread(row);
    } catch (error) {
      if (seq === epoch && authorized(ctx) && picker.value === requestedWorkspace) {
        status.textContent = report(error);
        updateNavBadge(); // the count from this device doesn't belong to the workspace
        if (error?.status === 503 && error.code === "whatsapp_unavailable") {
          if (canReviewWorkspaceSetup()) {
            setInboxError("This workspace has no WhatsApp number yet. Your server owner links one in the companion, then chats appear here. Chats saved on this device come back when you log out.", "setup");
          } else {
            setInboxError("Ask a workspace owner to set up the shared inbox for this workspace.", "");
          }
        } else if (error?.status === 403) {
          setInboxError("Ask a workspace owner to check your access.", "");
        } else if (error?.status === 404) {
          setInboxError("Ask a workspace owner whether this server supports the shared WhatsApp inbox.", "");
        } else {
          setInboxError("Check the service and try again.");
        }
      }
    } finally {
      if (seq === epoch) reader.removeAttribute("aria-busy");
    }
  }

  const localNotice = "Replies are saved on this device. Connect WhatsApp Business in Settings to send them to customers.";
  function enterLocalMode() {
    reader.removeAttribute("aria-busy");
    epoch++;
    localMode = true;
    triageFilter = "all";
    searchQuery = "";
    searchInput.value = "";
    clear();
    syncLocalButton();
    loadLocalRules();
    paintLocalRule();
    setInboxError("");
    rows = loadLocalThreads();
    saveLocalThreads(rows);
    newLocalBtn.hidden = false;
    meterWrap.hidden = false;
    triageBar.hidden = false;
    grid.hidden = false;
    status.textContent = localNotice;
    paintReplyContext();
    renderConversationList();
    startCswTicker();
    setInboxEmpty(!rows.length, "No conversations yet", "New WhatsApp conversations show up here.", "+ New conversation");
    if (rows[0]) void showThread(rows[0]);
    else threadState.textContent = "No conversations yet.";
    window.OmniOverviewGrowth?.refresh();
  }

  async function enter() {
    leave();
    if (!readerActive()) return;
    localBtn.hidden = Boolean(inboxHost);
    signin.setAttribute("data-args", JSON.stringify([true, inboxHost ? "inbox" : "whatsapp"]));
    if (!backend.token) {
      enterLocalMode();
      return;
    }
    let scope = auth();
    const seq = epoch;
    status.textContent = "Checking workspace access…";
    refresh.hidden = false;
    if (!workspaces.length) {
      try { await loadWorkspaces(); }
      catch {
        if (seq === epoch && authorized(scope)) status.textContent = "Couldn't load your workspaces. Try refreshing.";
        return;
      }
      if (seq !== epoch || scope.token !== backend.token || scope.url !== backend.url || !readerActive()) return;
      scope = auth();
    }
    if (seq !== epoch || !authorized(scope)) return;
    const choices = workspaces.filter(w => Number.isSafeInteger(Number(w.id)) && Number(w.id) > 0 &&
      (!inboxHost || Number(w.id) === Number(workspaceId)));
    if (!choices.length) {
      status.textContent = "No workspace found for your account. Ask a workspace owner for access.";
      return;
    }
    for (const w of choices) {
      const option = node("option", w.name || "Workspace " + Number(w.id));
      option.value = String(Number(w.id));
      picker.append(option);
    }
    picker.value = choices.some(w => Number(w.id) === Number(workspaceId)) ? String(Number(workspaceId)) : picker.options[0].value;
    label.hidden = Boolean(inboxHost);
    await fetchList();
  }

  // Initialization for saved replies and thread meta
  threadMetaMap = loadThreadMeta();
  savedReplies = loadSavedReplies();
  renderSavedReplies();

  // Triage filter and live search events
  triageButtonsWrap.addEventListener("click", e => {
    const btn = e.target instanceof Element ? e.target.closest(".wa-triage-btn") : null;
    if (!btn || !btn.dataset.triage) return;
    triageFilter = btn.dataset.triage;
    renderConversationList();
  });
  searchInput.addEventListener("input", () => {
    searchQuery = searchInput.value.trim();
    renderConversationList();
  });

  // Collaboration event listeners
  localBtn.addEventListener("click", () => {
    if (localMode) void enter();
    else enterLocalMode();
  });

  newLocalBtn.addEventListener("click", async () => {
    if (!localMode) return;
    const session = epoch;
    const contactName = typeof askPrompt === "function"
      ? await askPrompt("Customer name or number", "New WhatsApp lead")
      : "New WhatsApp lead";
    if (!localMode || epoch !== session || !contactName?.trim()) return;
    const msg = typeof askPrompt === "function"
      ? await askPrompt("Incoming customer message", "Hi, can you share details about your services?")
      : "Hi, can you share details about your services?";
    if (!localMode || epoch !== session || !msg?.trim()) return;
    const id = "local-" + Date.now().toString(36);
    const now = new Date().toISOString();
    const rawLabel = contactName.trim();
    const digitsOnly = rawLabel.replace(/\D/g, "");
    const isPhoneLike = digitsOnly.length >= 7 && /^[+()0-9.\s-]+$/.test(rawLabel);
    const nextRow = {
      id,
      displayName: rawLabel,
      ...(isPhoneLike ? { phone: rawLabel } : {}),
      assignee: "",
      humanTakeover: false,
      resolved: false,
      unreadCount: 0,
      lastMessageAt: now,
      whisperNotes: [],
      messages: [{
        id: "m-" + Date.now(),
        conversationId: id,
        direction: "inbound",
        kind: "text",
        body: msg.trim(),
        status: "received",
        timestamp: now
      }]
    };
    const nextRows = [nextRow, ...rows];
    if (!saveLocalThreads(nextRows)) {
      status.textContent = "Could not save the conversation. Check browser storage and try again.";
      return;
    }
    rows = nextRows;
    status.textContent = localNotice;
    triageFilter = "all";
    searchQuery = "";
    searchInput.value = "";
    renderConversationList();
    void showThread(nextRow, true);
    notify("Conversation added");
  });

  assignSel.addEventListener("change", async () => {
    if (!selected) return;
    const assignee = assignSel.value;
    if (localMode) {
      const row = rows.find(r => r.id === selected);
      if (row) { row.assignee = assignee; saveLocalThreads(rows); }
      activeMeta.assignee = assignee;
      renderConversationList();
      notify(assignee ? "Assigned to " + assignee : "Conversation unassigned");
      return;
    }
    if (!assignees || assignSel.disabled || assignee === "previous") return;
    const memberId = assignee ? Number(assignee) : null;
    if (memberId !== null && !assignees.some(m => m.id === memberId)) return;
    const request = { epoch, thread: selected, ctx: auth() };
    const stillHere = () => !localMode && request.epoch === epoch && authorized(request.ctx);
    assignRequest = request;
    assignSel.disabled = true;
    try {
      const data = await writeInbox(route() + "/" + encodeURIComponent(request.thread) + "/assign", {
        method: "POST", body: JSON.stringify({ memberId })
      });
      if (!stillHere()) return;
      if (data.conversationId !== request.thread || data.assigneeMemberId !== memberId) {
        throw new Error("Assignment not confirmed. Refresh the inbox.");
      }
      const updated = { assignee: data.assignee || "", assigneeMemberId: memberId,
        assigneeState: data.assigneeState || null };
      const row = rows.find(r => r.id === request.thread);
      if (row) Object.assign(row, updated);
      if (selected === request.thread) {
        Object.assign(activeMeta, updated);
        notify(updated.assignee ? "Assigned to " + updated.assignee : "Conversation unassigned");
      }
      renderConversationList();
    } catch (e) {
      if (stillHere() && selected === request.thread) notify(e?.message || "Couldn't update the assignee");
    } finally {
      if (assignRequest === request) assignRequest = null;
      if (stillHere() && selected) fillAssigneeOptions(activeMeta.assignee);
    }
  });

  takeoverBtn.addEventListener("click", async () => {
    if (!selected) return;
    if (takeoverBtn.disabled) return;
    const nextPaused = !activeMeta.humanTakeover;
    if (localMode) {
      const row = rows.find(r => r.id === selected);
      if (!row || !saveLocalThreadChange(row, { humanTakeover: nextPaused })) {
        showTakeoverError("This browser couldn’t save the change. Try again when storage is available.");
        return;
      }
      showTakeoverError();
      activeMeta.humanTakeover = nextPaused;
      paintThreadBar();
      renderConversationList();
      notify(nextPaused ? "Takeover saved in this browser." : "Takeover ended.");
      return;
    }
    const ctx = auth(), threadId = selected, reqEpoch = epoch, reqThreadEpoch = threadEpoch, reqRoute = route();
    takeoverBtn.disabled = true;
    try {
      const data = await writeInbox(reqRoute + "/" + encodeURIComponent(threadId) + "/takeover", {
        method: "POST", body: JSON.stringify({ paused: nextPaused })
      });
      if (epoch !== reqEpoch || threadEpoch !== reqThreadEpoch || localMode || route() !== reqRoute || !authorized(ctx) || selected !== threadId) return;
      activeMeta.humanTakeover = Boolean(data.humanTakeover);
      const row = rows.find(r => r.id === selected);
      if (row) row.humanTakeover = row.botMuted = activeMeta.humanTakeover;
      paintThreadBar();
      renderConversationList();
      notify(activeMeta.humanTakeover ? "You took over. Bot replies are paused." : "Automation resumed");
    } catch (e) {
      if (epoch === reqEpoch && threadEpoch === reqThreadEpoch && !localMode && route() === reqRoute && authorized(ctx) && selected === threadId) {
        notify(e?.message || "Couldn't update takeover status");
      }
    } finally {
      if (epoch === reqEpoch && threadEpoch === reqThreadEpoch && !localMode) takeoverBtn.disabled = false;
    }
  });

  resolveBtn.addEventListener("click", () => {
    if (!selected) return;
    const nextResolved = !activeMeta.resolved;
    const row = rows.find(r => r.id === selected);
    if (row && nextResolved && localMode && row.unreadCount) {
      row.unreadCount = 0;
    }
    setConvMeta(selected, { resolved: nextResolved });
    activeMeta.resolved = nextResolved;
    paintThreadBar();
    renderConversationList();
    notify(nextResolved ? "Marked as resolved" : "Conversation reopened");
  });

  // Internal notes are a distinct Team record, never a customer reply.
  async function addWhisperNote() {
    if (!selected) return;
    const text = whisperInput.value.trim();
    if (!text) {
      whisperInput.focus();
      setNoteStatus("Write a note first.", true);
      return;
    }
    if (text.length > 1000) {
      whisperInput.focus();
      setNoteStatus("Keep internal notes to 1,000 characters or fewer.", true);
      return;
    }
    const row = rows.find(r => r.id === selected);
    if (!row) return;
    if (!localMode) {
      const opened = loadedThread;
      if (!noteThreadOpen(opened) || !Array.isArray(opened.notes)) return;
      const key = noteKey(opened);
      if (pendingNotes.has(key)) return;
      if (opened.notes.length >= 50) return setNoteStatus("This conversation has 50 notes. Remove one before adding another.");
      if (!globalThis.crypto?.randomUUID) return setNoteStatus("Open the secure app to save this note.");
      let retry = noteRetries.get(key);
      if (retry?.text !== text) {
        retry = { text, requestId: crypto.randomUUID() };
        if (!noteRetries.has(key) && noteRetries.size >= 32) noteRetries.delete(noteRetries.keys().next().value);
        noteRetries.set(key, retry);
      }
      const { requestId } = retry;
      const op = { opened };
      pendingNotes.set(key, op);
      setNoteStatus("Saving note…");
      paintNoteAccess();
      try {
        const data = await writeInbox(opened.path + "/" + encodeURIComponent(opened.row.id) + "/notes", {
          method: "POST", body: JSON.stringify({ text, requestId })
        });
        if (!noteThreadOpen(opened) || pendingNotes.get(key) !== op) return;
        const saved = parseTeamNotes(data);
        if (data.conversationId !== opened.row.id || !saved?.some(n => n.id === data.noteId && n.text === text && n.canRemove)) {
          throw new Error("Unconfirmed note save");
        }
        opened.notes = saved;
        const sameText = whisperInput.value.trim() === text;
        if (sameText) whisperInput.value = "";
        noteRetries.delete(key);
        renderMessages(getThreadMessages(opened.row) || [], opened.row.id);
        setNoteStatus(sameText ? "Note saved for this team. Nothing was sent."
          : "Earlier note saved. New edits are still in the field.");
        whisperInput.focus();
      } catch (error) {
        if (!noteThreadOpen(opened) || pendingNotes.get(key) !== op) return;
        if (error?.status === 403) {
          clear();
          status.textContent = report(error);
          return;
        }
        setNoteStatus(error?.status === 409 ? (error.message || "Refresh before retrying this note.")
          : "Note not confirmed. Your text is still here. Try saving again.");
      } finally {
        if (pendingNotes.get(key) === op) {
          pendingNotes.delete(key);
          paintNoteAccess();
        }
      }
      return;
    }
    const author = (typeof backend === "object" && backend.email)
      ? backend.email
      : (activeMeta.assignee || "Team");
    const existing = getWhisperNotes(row);
    const nextNotes = [
      ...existing,
      { id: uid("wn"), author, text: text.slice(0, 1000), createdAt: new Date().toISOString() }
    ].slice(-50);
    setConvMeta(selected, { whisperNotes: nextNotes });
    whisperInput.value = "";
    const msgs = getThreadMessages(row) || [];
    renderMessages(msgs, selected);
    renderConversationList();
    setNoteStatus("Note saved in this browser. Nothing was sent.");
  }
  whisperAddBtn.addEventListener("click", addWhisperNote);
  whisperInput.addEventListener("input", () => setNoteStatus());
  whisperInput.addEventListener("keydown", e => {
    if (!e.isComposing && (e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      addWhisperNote();
    }
  });
  thread.addEventListener("click", async e => {
    const delBtn = e.target instanceof Element ? e.target.closest("[data-whisper-del]") : null;
    if (!delBtn || !selected) return;
    const noteId = delBtn.dataset.whisperDel;
    const row = rows.find(r => r.id === selected);
    if (!row) return;
    if (!localMode) {
      const opened = loadedThread;
      if (!noteThreadOpen(opened)) return;
      const key = noteKey(opened);
      if (pendingNotes.has(key)) return;
      const id = Number(noteId), target = opened.notes?.find(n => n.id === id && n.canRemove);
      if (!target || !await askConfirm("Remove this internal note? The customer’s conversation will not change.",
        { safeDefault: true, okLabel: "Remove note" })) return;
      if (!noteThreadOpen(opened) || pendingNotes.has(key) || !opened.notes.includes(target)) return;
      const op = { opened };
      pendingNotes.set(key, op);
      setNoteStatus("Removing note…");
      paintNoteAccess();
      try {
        const data = await writeInbox(opened.path + "/" + encodeURIComponent(row.id) + "/notes/" + id, { method: "DELETE" });
        if (!noteThreadOpen(opened) || pendingNotes.get(key) !== op) return;
        if (!data?.ok || data.conversationId !== row.id || data.noteId !== id) throw new Error("Unconfirmed note removal");
        opened.notes = opened.notes.filter(n => n.id !== id);
        renderMessages(getThreadMessages(row) || [], row.id);
        setNoteStatus("Internal note removed.");
        whisperInput.focus();
      } catch (error) {
        if (!noteThreadOpen(opened) || pendingNotes.get(key) !== op) return;
        if (error?.status === 403 && error.code === "whatsapp_forbidden") {
          clear();
          status.textContent = report(error);
        } else setNoteStatus("Could not confirm removal. Refresh the conversation and check the note.");
      } finally {
        if (pendingNotes.get(key) === op) {
          pendingNotes.delete(key);
          paintNoteAccess();
        }
      }
      return;
    }
    const nextNotes = getWhisperNotes(row).filter(n => n.id !== noteId);
    setConvMeta(selected, { whisperNotes: nextNotes });
    const msgs = getThreadMessages(row) || [];
    renderMessages(msgs, selected);
    renderConversationList();
    notify("Internal note removed");
  });

  // Editable Saved Replies library events
  function setSavedReplyFormOpen(open) {
    srAddBox.hidden = !open;
    srToggleBtn.setAttribute("aria-expanded", String(open));
    srToggleBtn.textContent = open ? "Hide form" : "New snippet";
    if (open) srTitle.focus();
  }
  srToggleBtn.addEventListener("click", () => setSavedReplyFormOpen(srAddBox.hidden));
  srCancelBtn.addEventListener("click", () => {
    srTitle.value = "";
    srTpl.value = "";
    srBody.value = "";
    setSavedReplyFormOpen(false);
  });
  srSaveBtn.addEventListener("click", () => {
    const titleVal = srTitle.value.trim();
    const bodyVal = srBody.value.trim();
    const rawTpl = srTpl.value.trim().toLowerCase().replace(/[\s-]+/g, "_");
    if (!titleVal) { srTitle.focus(); notify("Add a title for this snippet"); return; }
    if (titleVal.length > 80) { srTitle.focus(); notify("Keep the title to 80 characters or fewer"); return; }
    if (!bodyVal) { srBody.focus(); notify("Add the reply text for this snippet"); return; }
    if (bodyVal.length > 2000) { srBody.focus(); notify("Keep reply text to 2,000 characters or fewer"); return; }
    if (rawTpl && !/^[a-z0-9_]{1,80}$/.test(rawTpl)) {
      srTpl.focus();
      notify("Template names can only use lowercase letters, numbers, and underscores");
      return;
    }
    const next = [
      ...savedReplies,
      { id: uid("sr"), title: titleVal.slice(0, 80), templateName: rawTpl, body: bodyVal.slice(0, 2000) }
    ];
    persistSavedReplies(next);
    renderSavedReplies();
    paintReplyGuard();
    srTitle.value = "";
    srTpl.value = "";
    srBody.value = "";
    setSavedReplyFormOpen(false);
    notify("Saved reply added");
  });
  srRestoreBtn.addEventListener("click", () => {
    persistSavedReplies(DEFAULT_SAVED_REPLIES.map(item => ({ ...item })));
    renderSavedReplies();
    paintReplyGuard();
    notify("Default replies restored");
  });
  srList.addEventListener("click", e => {
    if (!(e.target instanceof Element)) return;
    const insertBtn = e.target.closest("[data-sr-insert]");
    if (insertBtn) {
      const item = savedReplies.find(x => x.id === insertBtn.dataset.srInsert);
      if (!item) return;
      const cur = replyText.value.trim();
      const matchesExistingSnippet = savedReplies.some(x => x.body.trim() === cur);
      replyEditRevision++;
      replyText.value = (!cur || matchesExistingSnippet) ? item.body : (replyText.value + "\n" + item.body);
      const row = rows.find(r => r.id === selected);
      const csw = computeCsw(row);
      if (csw.state === "closed" && item.templateName) {
        tplSel.value = item.templateName;
      }
      paintReplyGuard();
      setComposerMode("reply");
      replyText.focus();
      notify("Inserted " + item.title);
      return;
    }
    const delBtn = e.target.closest("[data-sr-delete]");
    if (delBtn) {
      const id = delBtn.dataset.srDelete;
      const removed = savedReplies.find(x => x.id === id);
      const next = savedReplies.filter(x => x.id !== id);
      persistSavedReplies(next);
      if (removed && removed.templateName && tplSel.value === removed.templateName) {
        replyEditRevision++;
        tplSel.value = "";
      }
      renderSavedReplies();
      paintReplyGuard();
      notify("Saved reply removed");
    }
  });

  replyText.addEventListener("input", () => { replyEditRevision++; });
  tplSel.addEventListener("change", () => {
    replyEditRevision++;
    const found = savedReplies.find(t => t.templateName && t.templateName === tplSel.value);
    if (found && found.body) replyText.value = found.body;
    paintReplyGuard();
  });

  const replyPending = path => {
    const active = pendingReplies.get(path);
    return Boolean(active && authorized(active.auth));
  };
  function replyOutcome(receipt, row, mode, body) {
    if (receipt?.conversationId !== row.id || receipt.mode !== mode || receipt.body !== body ||
        typeof receipt.id !== "string" || !receipt.id.trim() || typeof receipt.timestamp !== "string" ||
        !Number.isFinite(Date.parse(receipt.timestamp))) return "";
    if (receipt.dryRun === true && receipt.status === "dry_run") return "dry_run";
    if (receipt.dryRun !== false || /^(stub-msg-|dryrun-)/.test(receipt.id)) return "";
    return ["queued", "sent", "accepted", "delivered", "read", "failed"].includes(receipt.status)
      ? receipt.status : "";
  }

  async function submitReply(asDraft) {
    if (!selected) return;
    const body = replyText.value.trim();
    if (!body) { replyText.focus(); notify("Write a reply first"); return; }
    const mode = tplSel.value ? "template" : "text";
    const row = rows.find(r => r.id === selected);
    if (!row) return;

    if (!localMode && asDraft) {
      if (!currentThread(row)) return notify("Reopen the conversation before saving.");
      notify(saveServerDraft(selected, body) ? "Draft saved for this session, not sent" : "Could not save the draft. Copy your text before leaving.");
      return;
    }

    // Recompute on the actual click or keyboard submit, not just the one-minute display tick.
    paintCswPill();
    if (!asDraft && !paintReplyGuard()) return;

    if (localMode) {
      if (asDraft) {
        const draft = { body, templateName: tplSel.value };
        if (!saveLocalThreadChange(row, { draft })) {
          paintReplySaveError("Draft not saved. Try Save draft again or copy your text before leaving.");
          notify("Draft not saved. Nothing was sent.");
          return;
        }
        paintReplySaveError();
        notify("Draft saved to this conversation, not sent");
        return;
      }
      const now = new Date().toISOString();
      const entryId = "r-" + Date.now().toString(36);
      const isTemplatePreview = mode === "template";
      const entry = {
        id: entryId,
        conversationId: selected,
        direction: "outbound",
        kind: "text",
        mode,
        templateName: tplSel.value || "",
        body,
        status: isTemplatePreview ? "template_preview" : "local_preview",
        timestamp: now
      };
      if (!saveLocalThreadChange(row, {
        draft: undefined,
        messages: [...(row.messages || []), entry],
        lastMessageAt: now,
        unreadCount: 0,
        humanTakeover: true
      })) {
        paintReplySaveError("Reply not saved. Try Save reply again or copy your text before leaving.");
        notify("Reply not saved. Nothing was sent.");
        return;
      }
      activeMeta.humanTakeover = true;
      showTakeoverError();
      paintReplySaveError();
      paintReplyContext();
      renderMessages(row.messages, selected);
      paintThreadBar();
      renderConversationList();
      replyText.value = "";
      notify(isTemplatePreview ? "Template preview saved locally. Nothing was sent." : "Preview saved locally. Nothing was sent.");
      return;
    }

    const path = route() + "/" + encodeURIComponent(row.id);
    const opened = loadedThread;
    if (!opened || replyPending(path)) return;
    pendingReplies.set(path, opened);
    paintReplySaveError();
    sendButton.disabled = true;
    sendButton.textContent = "Sending…";
    const sentTemplate = tplSel.value;
    const sentDraftKey = draftKey(row.id), sentEmail = backend.email;
    const saved = loadServerDrafts()[sentDraftKey];
    const sentDraft = saved?.body === body && saved.templateName === sentTemplate ? saved : null;
    const sentEditRevision = replyEditRevision;
    let retry = replyRetries.get(path);
    if (!retry || retry.body !== body || retry.mode !== mode || retry.templateName !== sentTemplate) {
      const requestId = globalThis.crypto?.randomUUID
        ? crypto.randomUUID()
        : ("reply-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10));
      retry = { body, mode, templateName: sentTemplate, requestId };
      if (!replyRetries.has(path) && replyRetries.size >= 32) replyRetries.delete(replyRetries.keys().next().value);
      replyRetries.set(path, retry);
    }
    const { requestId } = retry;
    try {
      const receipt = await writeInbox(path + "/reply", {
        method: "POST",
        headers: { "Idempotency-Key": requestId },
        body: JSON.stringify({ body, mode, templateName: sentTemplate, requestId })
      });
      const outcome = replyOutcome(receipt, row, mode, body);
      const progressed = outcome && outcome !== "dry_run" && outcome !== "failed";
      const sameSession = opened.auth.token === backend.token &&
        opened.auth.url === backend.url && sentEmail === backend.email;
      if (progressed && sameSession && replyRetries.get(path) === retry) replyRetries.delete(path);
      const consumed = progressed && sameSession && sentDraft && consumeServerDraft(sentDraftKey, sentDraft);
      const originalView = opened === loadedThread && currentThread(row);
      const reopenedView = consumed && !localMode && readerActive() &&
        selected === row.id && sentDraftKey === draftKey(row.id);
      if (!originalView && !reopenedView) return;
      if (!outcome) {
        paintReplySaveError("Reply outcome unconfirmed. Your draft is still here. Refresh the conversation before trying again.");
        return;
      }
      if (replyRetries.get(path) === retry) replyRetries.delete(path);
      if (outcome === "failed") {
        paintReplySaveError("WhatsApp reported a failed reply. Your draft is still here.");
      } else if (outcome === "dry_run") {
        notify("Reply saved. Nothing was sent to WhatsApp yet. Your draft is still here.");
      } else {
        const unchangedEditor = replyText.value.trim() === body && tplSel.value === sentTemplate &&
          (originalView ? replyEditRevision === sentEditRevision && (!sentDraft || consumed) :
            replyEditRevision === replyLoadedRevision);
        if (unchangedEditor) {
          replyText.value = "";
          if (sentTemplate) tplSel.value = "";
        }
        // A re-opened editor may still be waiting for its authorized thread read.
        if (!currentThread(loadedThread?.row)) return;
        notify(receipts[outcome]);
      }
      // Update only the currently open scoped thread, without resetting
      // drafts, notes, loaded older pages, focus or the history cursor.
      if (liveCurrent(liveInbox)) {
        if (liveInbox.busy) liveInbox.refreshAfterReply = true;
        else void updateLiveInbox(liveInbox);
      }
    } catch (error) {
      if (opened === loadedThread && currentThread(row)) {
        paintReplySaveError(error?.status === 403 ?
          "This account can’t reply in the selected workspace. Your draft is still here." :
          error?.status === 409 ?
            "This reply conflicts with an earlier attempt. Check the conversation before making a new reply." :
            "Reply outcome unconfirmed. Your draft is still here. Refresh the conversation before trying again.");
      }
    } finally {
      if (pendingReplies.get(path) === opened) pendingReplies.delete(path);
      if (selected) paintReplyGuard();
    }
  }

  replyForm.addEventListener("submit", e => { e.preventDefault(); void submitReply(false); });
  replyText.addEventListener("keydown", e => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); void submitReply(false); }
  });
  replyDraftBtn.addEventListener("click", () => void submitReply(true));

  logContactBtn.addEventListener("click", () => {
    const row = rows.find(r => r.id === selected);
    // A retained control must not move a no-longer-open thread into Contacts.
    if (!row || !(localMode || currentThread(row))) return;
    if (!window.OmniContacts) { notify("Contacts isn't ready yet. Try again in a moment."); return; }
    const known = savedContact(row);
    if (known) {
      $("wa-thread-more").open = false;
      openSection("contacts");
      window.OmniContacts.openContact(known.id);
      return;
    }
    const payload = {
      ...contactPayload(row),
      stage: "lead",
      note: "Linked from WhatsApp (" + (row.assignee ? "assigned to " + row.assignee : "unassigned") + ")"
    };
    const res = typeof window.OmniContacts.saveManualSource === "function"
      ? window.OmniContacts.saveManualSource(payload)
      : { ok: Boolean(window.OmniContacts.upsert(payload)) };
    if (!res?.ok) {
      if (res?.reason === "capacity") notify("Contacts reached the 2,000-contact limit. Remove older contacts first.");
      else if (res?.reason === "quota") notify("Browser storage is full. Export a backup and clear older items first.");
      else notify("Could not save to Contacts. Check browser storage and try again.");
      return;
    }
    $("wa-thread-more").open = false;
    paintThreadBar();
    notify("Saved to Contacts as a lead");
  });

  refresh.addEventListener("click", () => void refreshInbox(selected));
  picker.addEventListener("change", () => fetchList());
  const resetReaderHome = () => {
    leave();
    if (inboxHost) {
      inboxHost.open = false;
      inboxHost = null;
      readerHome.after(reader);
    }
  };
  window.OmniWhatsAppInbox = {
    enter: () => { if (inboxHost) resetReaderHome(); return enter(); },
    leave: resetReaderHome,
    showInInbox(host) {
      if (!host?.open || !inboxPage.classList.contains("active") || inboxPage.dataset.inboxView) return;
      if (inboxHost === host) return;
      resetReaderHome();
      inboxHost = host;
      host.append(reader);
      return enter();
    },
    closeInInbox(host) { if (inboxHost === host) resetReaderHome(); },
    // What the Automation and Tools tabs, the bell and the funnel map may read. Browser chats only: workspace messages stay in the inbox.
    threads: () => (localMode ? rows : backend.token ? [] : loadLocalThreads()).map(row => ({
      id: row.id, name: name(row), phone: row.phone || "", unread: isRowResolved(row) ? 0 : Number(row.unreadCount) || 0,
      inbound: (Array.isArray(row.messages) ? row.messages : []).filter(m => m?.direction === "inbound").map(m => String(m.body || ""))
    })),
    openThread(id, draft = "") {
      const row = rows.find(r => r.id === id);
      if (!row) return false;
      void showThread(row, true).then(() => {
        if (selected !== row.id || !draft || replyText.value.trim()) return;
        replyText.value = draft;
        replyText.dispatchEvent(new Event("input", { bubbles: true }));
        replyText.focus({ preventScroll: true });
      });
      return true;
    },
    rules: () => { if (!localMode) loadLocalRules(); return JSON.parse(JSON.stringify(localRules)); },
    editRule(kind) {
      if (ruleKind.value !== kind) {
        ruleKind.value = kind;
        ruleKind.dispatchEvent(new Event("change", { bubbles: true }));
      }
      $("wa-rule-preview").open = true;
      $("wa-rule-preview").scrollIntoView({ block: "nearest" });
      (kind === "keyword" && !ruleKeyword.value ? ruleKeyword : ruleText).focus({ preventScroll: true });
    },
    refresh: () => {
      savedReplies = loadSavedReplies();
      threadMetaMap = loadThreadMeta();
      renderSavedReplies();
      if (localMode) {
        rows = loadLocalThreads();
        renderConversationList();
      } else {
        updateNavBadge();
      }
    }
  };
  if (readerActive()) void enter();
  else {
    threadMetaMap = loadThreadMeta();
    if (!backend.token) {
      rows = loadLocalThreads();
      updateNavBadge();
    }
  }
})();
