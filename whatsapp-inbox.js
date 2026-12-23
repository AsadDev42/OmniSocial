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
    { id: "tosend", label: "To send", local: true },
    { id: "resolved", label: "Resolved" },
    { id: "archived", label: "Archived", local: true }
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
          <p><label><input type="checkbox" id="wa-rule-paused"> Pause this rule</label></p>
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
          <button type="button" class="wa-triage-btn" data-triage="tosend" aria-pressed="false" data-wa-local><span>To send</span><span class="meta-text" data-triage-count="tosend">0</span></button>
          <button type="button" class="wa-triage-btn" data-triage="resolved" aria-pressed="false"><span>Resolved</span><span class="meta-text" data-triage-count="resolved">0</span></button>
          <button type="button" class="wa-triage-btn" data-triage="archived" aria-pressed="false" data-wa-local><span>Archived</span><span class="meta-text" data-triage-count="archived">0</span></button>
        </div>
        <input type="search" id="wa-inbox-search" aria-label="Search conversations" placeholder="Search conversations" autocomplete="off" spellcheck="false">
        <select id="wa-label-filter" class="wa-label-filter" aria-label="Show chats with one label" hidden></select>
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
                <span id="wa-thread-facts" class="wa-thread-facts"></span>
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
                  <label data-wa-local>Stage in Contacts <select id="wa-stage-select"></select></label>
                  <div class="wa-label-edit" data-wa-local>
                    <span id="wa-label-title">Labels</span>
                    <span class="wa-label-chips" id="wa-label-chips"></span>
                    <div class="wa-label-add">
                      <input id="wa-label-input" list="wa-label-list" maxlength="30" autocomplete="off" placeholder="Add a label" aria-labelledby="wa-label-title">
                      <datalist id="wa-label-list"></datalist>
                      <button type="button" class="ghost small" id="wa-label-add">Add</button>
                    </div>
                  </div>
                  <div class="wa-thread-acts">
                    <button type="button" class="plain" id="wa-log-contact-btn">Save to Contacts</button>
                    <button type="button" class="plain" data-wa-chat="remind" data-wa-local>Set a reminder</button>
                    <button type="button" class="plain" data-wa-chat="edit" data-wa-local>Edit name and number</button>
                    <button type="button" class="plain" data-wa-chat="unread" data-wa-local>Mark as unread</button>
                    <button type="button" class="plain" data-wa-chat="export" data-wa-local>Export this chat</button>
                    <button type="button" class="plain" data-wa-chat="optout" data-wa-local>Mark as opted out</button>
                    <button type="button" class="plain" data-wa-chat="archive" data-wa-local>Archive</button>
                    <button type="button" class="plain danger" data-wa-chat="delete" data-wa-local>Delete chat</button>
                  </div>
                </div>
              </details>
            </div>
          </div>
          <p id="wa-takeover-error" class="mod-notice" role="status" hidden></p>
          <div id="wa-strips" class="wa-strips"></div>
          <p id="wa-inbox-thread-state" role="status">Select a conversation</p>
          <button type="button" class="ghost small" id="wa-history-older" aria-controls="wa-inbox-thread" hidden>Load older messages</button>
          <p id="wa-history-status" class="meta-text" role="status" hidden></p>
          <ol id="wa-inbox-thread" class="wa-inbox-thread"></ol>
          <div class="wa-composer-dock" id="wa-composer-dock" data-wa-composer-mode="reply">
            <div class="wa-composer-tabs" id="wa-composer-tabs" role="tablist" aria-label="Message tools">
              <button type="button" class="wa-ctab" role="tab" data-wa-cmode="reply" aria-selected="true">Reply</button>
              <button type="button" class="wa-ctab" role="tab" data-wa-cmode="log" aria-selected="false" data-wa-local>Log their message</button>
              <button type="button" class="wa-ctab" role="tab" data-wa-cmode="note" aria-selected="false">Internal note</button>
              <button type="button" class="wa-ctab" role="tab" data-wa-cmode="saved" aria-selected="false">Saved replies</button>
            </div>
            <form class="wa-reply-box" id="wa-reply-form" hidden>
              <div class="mod-notice" id="wa-billing-guard" role="status" hidden></div>
              <ul class="wa-files" id="wa-reply-files" aria-label="Files in this reply" hidden></ul>
              <div class="wa-reply-input-row">
                <textarea id="wa-reply-text" rows="2" placeholder="Write a WhatsApp reply…" aria-label="WhatsApp reply message"></textarea>
              </div>
              <div class="wa-reply-acts">
                <button type="button" class="ghost wa-attach-btn" id="wa-attach-btn" aria-label="Attach a photo or file" title="Attach a photo or file" data-wa-local><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11.5l-8.2 8.2a5 5 0 0 1-7.1-7.1l8.6-8.6a3.4 3.4 0 0 1 4.8 4.8l-8.6 8.6a1.7 1.7 0 0 1-2.4-2.4l7.9-7.9"/></svg></button>
                <button type="button" class="ghost small" id="wa-reply-ai-btn" aria-describedby="wa-reply-state"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 4l1.8 4.7L16.5 10.5l-4.7 1.8L10 17l-1.8-4.7L3.5 10.5l4.7-1.8zM18 14l.9 2.1L21 17l-2.1.9L18 20l-.9-2.1L15 17l2.1-.9z"/></svg><span>Reply with AI</span></button>
                <select id="wa-template-select" aria-label="Reply mode or template"></select>
                <span class="wa-acts-gap"></span>
                <button type="submit" class="btn wa-send-btn" id="wa-reply-send-btn" aria-describedby="wa-billing-guard wa-reply-mode-hint wa-draft-save-error" disabled>Send</button>
                <button type="button" class="btn wa-open-btn" id="wa-reply-open-btn" aria-describedby="wa-reply-mode-hint" data-wa-local>Open in WhatsApp</button>
              </div>
              <span class="meta-text" id="wa-reply-mode-hint">Connect the WhatsApp companion to send live replies</span>
              <p class="meta-text wa-reply-state" id="wa-reply-state" role="status"></p>
              <p class="mod-notice" id="wa-draft-save-error" role="status" hidden></p>
            </form>
            <form class="wa-log-box" id="wa-log-form" novalidate>
              <label class="flabel nomargin" for="wa-log-text">What did they write?</label>
              <ul class="wa-files" id="wa-log-files" aria-label="Files they sent" hidden></ul>
              <textarea id="wa-log-text" rows="2" maxlength="4000" placeholder="Paste the message you got in WhatsApp" aria-describedby="wa-log-status"></textarea>
              <div class="wa-reply-acts">
                <button type="button" class="ghost wa-attach-btn" id="wa-log-attach" aria-label="Add a photo or file they sent" title="Add a photo or file they sent"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11.5l-8.2 8.2a5 5 0 0 1-7.1-7.1l8.6-8.6a3.4 3.4 0 0 1 4.8 4.8l-8.6 8.6a1.7 1.7 0 0 1-2.4-2.4l7.9-7.9"/></svg></button>
                <label class="wa-log-when">Received <input type="datetime-local" id="wa-log-when"></label>
                <span class="wa-acts-gap"></span>
                <button type="submit" class="btn" id="wa-log-add">Add to chat</button>
              </div>
              <p class="mod-notice" id="wa-log-status" role="status" hidden></p>
            </form>
            <input type="file" id="wa-file-input" multiple hidden tabindex="-1" aria-label="Choose photos or files">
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
                <div><strong>Saved replies</strong> <span class="meta-text" id="wa-sr-count"></span> <span class="meta-text">Write {name} where the first name goes.</span></div>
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
                    <label class="flabel" for="wa-sr-tpl">Meta template name (only for the official connection)</label>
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
  setupMethods.innerHTML = `<h2>Ways to connect</h2>
    <div class="wa-method"><div><h3>Meta Cloud API</h3><p class="hintline">The official way, for a business number. The person who runs your server sets it up once.</p></div><button type="button" class="ghost">Open setup instructions</button></div>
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
  const replyAiBtn = $("wa-reply-ai-btn"), replyState = $("wa-reply-state"), replyHint = $("wa-reply-mode-hint");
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
  const strips = $("wa-strips"), threadFacts = $("wa-thread-facts"), labelFilterSel = $("wa-label-filter");
  const stageSel = $("wa-stage-select"), labelChips = $("wa-label-chips"), labelInput = $("wa-label-input"), labelList = $("wa-label-list");
  const attachBtn = $("wa-attach-btn"), openWaBtn = $("wa-reply-open-btn"), fileInput = $("wa-file-input");
  const replyFilesBox = $("wa-reply-files"), logFilesBox = $("wa-log-files");
  const logForm = $("wa-log-form"), logText = $("wa-log-text"), logWhen = $("wa-log-when"), logStatus = $("wa-log-status");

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
    marked_sent: "Marked as sent by you",
    imported: "From your WhatsApp export",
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
  let labelFilter = "";
  let savedReplies = [];
  let replyFiles = [], logFiles = [], fileTarget = "reply";
  let editingSnippet = "";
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
  function clearServerDraft(convId) {
    try {
      const all = loadServerDrafts();
      delete all[draftKey(convId)];
      sessionStorage.setItem(SERVER_DRAFT_KEY, JSON.stringify(all));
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
    try {
      const raw = JSON.stringify(items.slice(0, 100));
      localStorage.setItem(SAVED_REPLIES_KEY, raw);
      savedReplies = items.slice(0, 100);
      window.recordBackupBaselineKey?.(SAVED_REPLIES_KEY, raw);
      return true;
    } catch {
      notify("Browser storage is full or blocked. The saved replies did not change.");
      return false;
    }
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
      document.dispatchEvent(new Event("wa-rules-change"));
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
      document.dispatchEvent(new Event("wa-rules-change"));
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
  // The first keyword reply keeps its old place in storage. More of them follow in a list, and here they are named "kw:" plus their id.
  const isKeywordRule = key => key === "keyword" || String(key).startsWith("kw:");
  const isRule = key => Object.hasOwn(ruleEvents, key) || (localMode && isKeywordRule(key) && Object.hasOwn(localRules, key));
  const MAX_KEYWORDS = 30;
  function readLocalRules() {
    let baseline = null, ready = false;
    const found = {};
    try {
      baseline = localStorage.getItem(LOCAL_RULES_KEY);
      ready = true;
      const data = JSON.parse(baseline || "{}");
      for (const kind of Object.keys(ruleEvents)) {
        const record = data?.[kind];
        if (record && typeof record === "object") found[kind] = {
          reply: ruleField(record.reply, 1000), keyword: kind === "keyword" ? ruleField(record.keyword, 60) : "",
          paused: record.paused === true
        };
      }
      for (const record of (Array.isArray(data?.keywords) ? data.keywords : []).slice(0, MAX_KEYWORDS)) {
        if (idOk(record?.id)) found["kw:" + record.id] = { reply: ruleField(record.reply, 1000), keyword: ruleField(record.keyword, 60), paused: record.paused === true };
      }
    } catch { /* Invalid old data can be replaced only on an explicit Save. */ }
    // Welcome and away used to be typed a second time under Agent preferences. Offer that text here as the starting draft.
    let old = null;
    try { old = JSON.parse(localStorage.getItem("sm-whatsapp") || "null"); } catch { /* Nothing to carry over. */ }
    for (const kind of ["welcome", "away"]) {
      if (!found[kind] && typeof old?.[kind] === "string" && old[kind].trim()) {
        found[kind] = { reply: ruleField(old[kind], 1000), keyword: "", paused: false };
      }
    }
    return { rules: found, baseline, ready };
  }
  function loadLocalRules() {
    const read = readLocalRules();
    localRules = read.rules;
    ruleBaseline = read.baseline;
    ruleStorageReady = read.ready;
    if (!isRule(editingRule)) editingRule = "welcome";
  }
  const emptyRule = r => !r?.reply?.trim() && !r?.keyword?.trim();
  function writeRules(next) {
    if (!ruleStorageReady || localStorage.getItem(LOCAL_RULES_KEY) !== ruleBaseline) return "changed";
    const out = {}, more = [];
    for (const [key, r] of Object.entries(next)) {
      if (!key.startsWith("kw:")) out[key] = r;
      else if (!emptyRule(r)) more.push({ id: key.slice(3), ...r });
    }
    if (more.length) out.keywords = more;
    try {
      const saved = JSON.stringify(out);
      localStorage.setItem(LOCAL_RULES_KEY, saved);
      window.recordBackupBaselineKey?.(LOCAL_RULES_KEY, saved);
      localRules = next;
      ruleBaseline = saved;
      return "";
    } catch { return "full"; }
  }
  // Used by the switches and buttons of the list. Text the person is still typing in the form stays there.
  function changeRules(next) {
    if (!localMode) return false;
    const typing = ruleHasChanges(), trouble = writeRules(next);
    if (trouble) {
      notify(trouble === "full" ? storageFull : "The replies were changed in another tab. Reload the page to see them.");
      return false;
    }
    if (!isRule(editingRule)) { editingRule = "keyword"; paintLocalRule(); }
    else if (!typing) paintLocalRule();
    else { paintRuleOptions(); paintRuleDiscard(); }
    document.dispatchEvent(new Event("wa-rules-change"));
    return true;
  }
  const keywordKeys = (rules = localRules) => Object.keys(rules).filter(isKeywordRule);
  const ruleLabel = key => ({ welcome: "Welcome reply", away: "Away reply", followup: "Follow-up" })[key] ||
    (localRules[key]?.keyword?.trim() ? "“" + localRules[key].keyword.trim() + "” reply" : "Keyword reply");
  function paintRuleOptions() {
    ruleKind.querySelectorAll("[data-more]").forEach(o => o.remove());
    const words = localRules.keyword?.keyword?.trim();
    ruleKind.querySelector('[value="keyword"]').textContent = "Keyword reply" + (localMode && words ? ": " + words : "");
    let after = ruleKind.querySelector('[value="keyword"]');
    for (const key of localMode ? keywordKeys().filter(k => k !== "keyword") : []) {
      const option = new Option("Keyword reply: " + (localRules[key].keyword.trim() || "new"), key);
      option.dataset.more = "";
      after.after(option);
      after = option;
    }
    ruleKind.value = editingRule;
  }
  function ruleList() {
    const base = { welcome: "Welcome", away: "Away", followup: "Follow-up" }, editable = localMode;
    const rules = localMode || workspaceRuleScope?.stamp ? localRules : {};
    const words = keywordKeys(rules).filter(k => k === "keyword" || !emptyRule(rules[k]));
    const item = (key, label, at = 0) => ({ key, label, editable, keyword: rules[key]?.keyword || "", reply: rules[key]?.reply || "", paused: Boolean(rules[key]?.paused),
      canMove: editable && at > 0, canDelete: editable && isKeywordRule(key) && !emptyRule(rules[key]) });
    return [item("welcome", base.welcome), ...(words.length ? words : ["keyword"]).map((k, at) => item(k, "Keyword reply", at)), item("away", base.away), item("followup", base.followup)];
  }
  // The order the official connection uses: stop words, a person has the chat, keywords from the top, away, then welcome for a first message.
  function pickRule(text, { first = false, away = false, takeover = false, optedOut = false } = {}) {
    const ready = key => localRules[key] && !localRules[key].paused && localRules[key].reply.trim();
    const answer = (key, why, also = []) => ({ key, label: ruleLabel(key), reply: localRules[key].reply, why, also });
    if (isOptOutText(text)) return { why: "optout" };
    if (optedOut && !OPT_IN.test(text)) return { why: "optedout" };
    if (takeover) return { why: "takeover" };
    const low = String(text).toLowerCase();
    const hits = keywordKeys().filter(k => ready(k) && localRules[k].keyword.trim() && low.includes(localRules[k].keyword.trim().toLowerCase()));
    if (hits.length) return answer(hits[0], "keyword", hits.slice(1).map(ruleLabel));
    if (away && ready("away")) return answer("away", "away");
    if (first && ready("welcome")) return answer("welcome", "welcome");
    return { why: "none" };
  }
  // Reply with AI gets the keyword reply that fits the last message, or the first one when none does.
  function replyRuleFor(row) {
    const last = [...(getThreadMessages(row) || [])].reverse().find(m => m?.direction === "inbound" && m.body);
    const hit = last && localMode ? pickRule(last.body) : null;
    return hit?.why === "keyword" ? localRules[hit.key] : localRules.keyword;
  }
  function ruleDraft() {
    return { reply: ruleText.value.slice(0, 1000), keyword: isKeywordRule(editingRule) ? ruleKeyword.value.slice(0, 60) : "",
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
    paintRuleOptions();
    ruleTrigger.textContent = ruleEvents[isKeywordRule(editingRule) ? "keyword" : editingRule];
    ruleKeywordFields.hidden = !isKeywordRule(editingRule);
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
    if (!canEditRule() || !isRule(ruleKind.value)) return;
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
    const draft = ruleDraft(), word = draft.keyword.trim().toLowerCase();
    if (isKeywordRule(editingRule)) {
      if (word && keywordKeys().some(k => k !== editingRule && localRules[k].keyword.trim().toLowerCase() === word)) {
        ruleStatus.textContent = "There is already a reply for this word. Edit that one, or use another word.";
        return ruleKeyword.focus();
      }
      if (!word && (draft.reply.trim() || editingRule !== "keyword")) {
        ruleStatus.textContent = "Write the word that starts this reply, like “price”.";
        return ruleKeyword.focus();
      }
    }
    const trouble = writeRules({ ...localRules, [editingRule]: draft });
    if (trouble) {
      ruleStatus.textContent = trouble === "full" ? "Couldn’t save the draft. Your text is still here."
        : "Couldn’t save safely. Copy your draft before reloading to check stored rules.";
      return;
    }
    ruleStatus.textContent = "Rule draft saved in this browser.";
    paintRuleOptions();
    paintRuleDiscard();
    document.dispatchEvent(new Event("wa-rules-change"));
  });
  ruleForm.addEventListener("submit", e => {
    e.preventDefault();
    if (!canEditRule()) return;
    const rule = ruleDraft();
    if (rule.paused) showRuleResult("This rule is paused. Nothing would run for this event.");
    else if (ruleConversation()?.humanTakeover) {
      showRuleResult("This conversation is under human takeover. The rule would not run.");
    } else if (!rule.reply.trim()) showRuleResult("Write a reply to preview this rule.");
    else if (isKeywordRule(editingRule) && !rule.keyword.trim()) showRuleResult("Enter the keyword this message should contain.");
    else if (isKeywordRule(editingRule) && !ruleSample.value.toLowerCase().includes(rule.keyword.trim().toLowerCase())) {
      showRuleResult("No keyword match. This message wouldn’t trigger the rule.");
    } else showRuleResult("Preview only, nothing sent: " + rule.reply);
  });

  function syncLocalButton() {
    setRuleView(localMode ? "local" : null);
    $("wa-inbox-title").textContent = "Conversations";
    $("wa-inbox-sub").textContent = "Assign, take over and reply from your WhatsApp Business number.";
    localBtn.textContent = localMode ? "Workspace inbox" : "This device";
    localBtn.setAttribute("aria-pressed", String(localMode));
    paintLocalOnly();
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
  // One lookup for many chats, so the list reads Contacts once. A chat keeps the id of its contact; older chats match by
  // number or name, and also when Contacts holds the number without its country code.
  function contactLookup() {
    const crm = window.OmniContacts;
    if (!crm?.createFinder) return () => null;
    const find = crm.createFinder(), all = crm.load?.() || [];
    return row => row && ((row.contactId && all.find(c => c.id === row.contactId)) || find(contactPayload(row)) ||
      (row.phone && all.find(c => c.phone && samePhone(c.phone, row.phone)))) || null;
  }
  const savedContact = row => row ? contactLookup()(row) : null;
  const unreadOf = row => {
    const n = Number(row?.unreadCount);
    return row && !row.archived && !isRowResolved(row) && Number.isSafeInteger(n) && n > 0 ? n : 0;
  };
  // The badge counts chats with something unread, the same number as the Unread filter and the bell.
  function updateNavBadge() {
    const navBadge = $("nav-whatsapp");
    if (!navBadge) return;
    const openUnread = rows.filter(unreadOf).length;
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
    freeOpt.textContent = localMode ? "Regular reply" : "Regular reply (24h window)";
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
      const editBtn = node("button", "Edit", "plain");
      editBtn.type = "button";
      editBtn.dataset.srEdit = item.id;
      editBtn.setAttribute("aria-label", "Edit saved reply " + item.title);
      const delBtn = node("button", "Delete", "plain");
      delBtn.type = "button";
      delBtn.dataset.srDelete = item.id;
      delBtn.setAttribute("aria-label", "Delete saved reply " + item.title);

      acts.append(insertBtn, editBtn, delBtn);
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
        : "This template stays here as unsent text. Approval and opt-in are unverified here. Approved templates may have fees.";
    } else if (!localMode && csw.state === "closed") {
      reason = "The 24-hour reply window closed. Wait for a new customer message or use an approved template through your provider.";
    } else if (!localMode && csw.state === "unknown") {
      reason = "We cannot verify the last customer message. Refresh the conversation. Your text stays here.";
    }
    if (!localMode && !currentThread(row)) {
      reason = "Open the conversation again to verify workspace access and the reply window.";
    }
    const key = route() + "/" + selected;
    const busy = !localMode && replyPending(key);
    sendButton.disabled = !row || (!localMode && (!!reason || busy));
    sendButton.textContent = localMode ? "Save reply" : busy ? "Sending…" : "Send reply";
    sendButton.classList.toggle("is-quiet", localMode);
    billingGuard.hidden = !reason;
    billingGuard.textContent = reason;
    return !sendButton.disabled;
  }

  function waitingSince(row) {
    const last = Array.isArray(row?.messages) ? row.messages[row.messages.length - 1] : null;
    const ms = last?.direction === "inbound" ? Date.now() - Date.parse(last.timestamp || "") : NaN;
    if (!Number.isFinite(ms) || ms < 0 || isRowResolved(row) || row.archived) return "";
    const minutes = Math.floor(ms / 60000), hours = Math.floor(minutes / 60), days = Math.floor(hours / 24);
    return days ? days + (days === 1 ? " day" : " days") : hours ? hours + " h" : Math.max(1, minutes) + " min";
  }
  function paintCswPill() {
    if (!selected) {
      cswPill.hidden = true;
      return;
    }
    const row = rows.find(r => r.id === selected);
    if (localMode) {
      const wait = waitingSince(row);
      cswPill.hidden = !wait;
      cswPill.textContent = wait ? "Waiting " + wait : "";
      cswPill.className = "wa-csw-pill" + (/day/.test(wait) ? " is-expiring" : " is-open");
      return;
    }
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
    // An archived chat stays out of every other list until it is taken out of the archive or gets a new message.
    if (filterId === "archived") return Boolean(row.archived);
    if (row.archived) return false;
    if (filterId === "tosend") return isUnsent(row.messages?.[row.messages.length - 1]);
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
    const parts = [name(row), row.phone || "", row.assignee || "", row.id || "", ...rowLabels(row)];
    const msgs = getThreadMessages(row);
    if (Array.isArray(msgs)) {
      for (const m of msgs) {
        if (m && typeof m.body === "string") parts.push(m.body);
        for (const f of messageFiles(m)) parts.push(f.name);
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
    paintLabelFilter();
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
    paintLocalOnly();
    paintChatDetails(contactRow);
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
      ? "Nothing is sent from here. Open in WhatsApp fills in the text, and you press Send there."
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
  function setComposerMode(mode, quiet = false) {
    const m = ["reply", "note", "saved"].includes(mode) || (mode === "log" && localMode) ? mode : "reply";
    if (composerDock) composerDock.dataset.waComposerMode = m;
    if (composerTabs) {
      for (const b of composerTabs.querySelectorAll("[data-wa-cmode]")) {
        b.setAttribute("aria-selected", String(b.dataset.waCmode === m));
        b.tabIndex = b.dataset.waCmode === m ? 0 : -1;
      }
    }
    const noteDet = $("wa-note-tools"), replyDet = $("wa-reply-tools");
    if (noteDet) noteDet.open = m === "note";
    if (replyDet) replyDet.open = m === "saved";
    if (m === "log" && !logWhen.value) logWhen.value = localTime(new Date());
    if (quiet) return;
    if (m === "note") $("wa-whisper-input")?.focus();
    else if (m === "log") logText.focus();
    else if (m === "reply" && selected) $("wa-reply-text")?.focus();
  }
  composerTabs?.addEventListener("click", e => {
    const b = e.target instanceof Element ? e.target.closest("[data-wa-cmode]") : null;
    if (b) setComposerMode(b.dataset.waCmode);
  });
  /* Arrow keys show another tool and stay on the tabs; Enter also moves to its text field. */
  composerTabs?.addEventListener("keydown", e => {
    const tabs = [...composerTabs.querySelectorAll("[data-wa-cmode]")].filter(b => b.getClientRects().length), i = tabs.indexOf(document.activeElement), n = tabs.length;
    const to = { ArrowRight: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
    if (i < 0 || to === undefined) return;
    e.preventDefault();
    setComposerMode(tabs[to].dataset.waCmode, true);
    tabs[to].focus();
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
    if (e.key === "Escape" && !document.querySelector("dialog[open]") && $("wa-thread-more").open) {
      $("wa-thread-more").open = false;
      $("wa-thread-more").querySelector("summary").focus();
      return;
    }
    if (e.key === "Escape" && !document.querySelector("dialog[open]") && page?.classList.contains("active") && reader.dataset.threadView === "open") {
      delete reader.dataset.threadView;
      syncWaThreadAttr();
    }
  });
  function resetThread(message = "Select a conversation") {
    delete reader.dataset.threadView;
    syncWaThreadAttr();
    setComposerMode("reply", true);
    for (const id of ["wa-thread-more", "wa-note-tools", "wa-reply-tools"]) $(id).open = false;
    clearLogForm();
    setReplyFiles([]);
    strips.replaceChildren();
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
    flushDraft();
    epoch++;
    localMode = false;
    noteRetries.clear();
    replyRetries.clear();
    pendingNotes.clear();
    triageFilter = "all";
    searchQuery = labelFilter = "";
    searchInput.value = "";
    syncLocalButton();
    clear();
    freeFileUrls();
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
      const files = messageFiles(m);
      item.dataset.msg = m.id || "";
      if (files.length) item.append(renderFiles(files));
      else if (m.kind && m.kind !== "text") item.append(node("p", (kinds[m.kind] || "Attachment") + " · Can't preview here"));
      if (typeof m.body === "string" && m.body) item.append(node("p", m.body, "wa-msg-body"));
      const meta = node("p", [sender, tplLabel, date(m.timestamp), receiptLabel].filter(Boolean).join(" · "), "wa-inbox-message-meta");
      item.append(localMode && row ? messageActions(row, m, entry === timeline[timeline.length - 1], meta) : meta);
      parts.append(item);
    }
    thread.append(parts);
    toNewest();
  }
  // The newest message is the one to read. Measured again after the pane is laid out, because a phone shows it only when a chat opens.
  let atNewest = true, threadRoom = 0;
  function toNewest() {
    atNewest = true;
    thread.scrollTop = thread.scrollHeight;
    requestAnimationFrame(() => { if (atNewest) thread.scrollTop = thread.scrollHeight; });
  }
  // A photo that loads late or a taller reply box must not push the newest message out of view.
  const keepNewest = () => { if (atNewest) thread.scrollTop = thread.scrollHeight; };
  thread.addEventListener("scroll", () => {
    const room = thread.scrollHeight - thread.clientHeight, resized = room !== threadRoom;
    threadRoom = room;
    // Only the reader leaves the newest message. A scroll that comes from a size change does not count.
    if (atNewest && resized) keepNewest();
    else atNewest = room - thread.scrollTop < 40;
  }, { passive: true });
  thread.addEventListener("load", keepNewest, true);
  thread.addEventListener("loadedmetadata", keepNewest, true);
  if (window.ResizeObserver) new ResizeObserver(keepNewest).observe(thread);

  function renderConversationList() {
    syncTriageUI();
    list.replaceChildren();
    const visible = rows.filter(row => matchesTriage(row, triageFilter) && matchesSearch(row, searchQuery) &&
      (!labelFilter || rowLabels(row).includes(labelFilter)));
    if (localMode) visible.sort((a, b) => (Date.parse(b.lastMessageAt) || 0) - (Date.parse(a.lastMessageAt) || 0));
    const contactOf = localMode ? contactLookup() : () => null;

    if (!visible.length) {
      updateNavBadge();
      const emptyLi = node("li");
      const emptyBox = node("div", null, "empty");
      const filtered = triageFilter !== "all" || searchQuery || labelFilter;
      emptyBox.append(node("p", rows.length && filtered ? "No conversations match your filter or search"
        : rows.length ? "Every chat is archived. Open Archived to see them." : "No conversations yet"));
      if (rows.length && filtered) {
        const resetBtn = node("button", "Clear filters", "ghost small mt3");
        resetBtn.type = "button";
        resetBtn.addEventListener("click", () => {
          triageFilter = "all";
          searchQuery = labelFilter = "";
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
      const unread = unreadOf(row) > 0;
      if (unread) button.classList.add("unread");
      button.append(node("span", initialsFor(display), "wa-row-ava"));
      const main = node("span", null, "wa-row-main");
      const top = node("span", null, "wa-row-top");
      top.append(node("strong", display));
      const when = date(row.lastMessageAt);
      if (when) top.append(node("span", when, "wa-row-when"));
      main.append(top);
      const lastMsg = Array.isArray(row.messages) && row.messages.length ? row.messages[row.messages.length - 1] : null;
      const draftText = localMode ? row.draft?.body?.trim() || (row.draft?.files?.length ? fileWords(row.draft.files) : "") : "";
      const lastText = lastMsg ? (typeof lastMsg.body === "string" && lastMsg.body.trim()) || fileWords(messageFiles(lastMsg)) : "";
      if (draftText) main.append(node("span", "Draft: " + draftText, "wa-row-preview"));
      else if (lastText) {
        main.append(node("span", (lastMsg.direction !== "outbound" ? "" : isUnsent(lastMsg) ? "Not sent yet: " : "You: ") + lastText, "wa-row-preview"));
      }
      const chips = node("span", null, "wa-row-chips");
      if (unread) chips.append(node("span", n + " unread", "wa-chip-pill unread"));
      if (isRowResolved(row)) chips.append(node("span", "Resolved", "wa-chip-pill ok"));
      if (row.assignee) chips.append(node("span", "Assigned: " + row.assignee +
        (row.assigneeState === "inactive" ? " (inactive)" : ""), "wa-chip-pill"));
      if (row.humanTakeover) chips.append(node("span", localMode ? "Takeover" : "Human takeover", "wa-chip-pill warn"));
      const csw = computeCsw(row);
      if (!localMode && csw.state === "closed" && csw.shortLabel) chips.append(node("span", csw.shortLabel, "wa-chip-pill danger"));
      const noteCount = localMode ? getWhisperNotes(row).length : 0;
      if (noteCount > 0) chips.append(node("span", noteCount + (noteCount === 1 ? " note" : " notes"), "wa-chip-pill"));
      if (isOptedOut(row, contactOf)) chips.append(node("span", "Opted out", "wa-chip-pill danger"));
      for (const word of rowLabels(row)) chips.append(node("span", word, "wa-chip-pill"));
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
    if (switched) flushDraft();
    // A draft that could not be saved gets one more try, so the question below is asked only when it is needed.
    if (switched && !draftSaveError.hidden) storeDraft();
    if (focus && switched && selected) {
      const prior = selected, ctx = auth(), visit = epoch;
      const currentRow = rows.find(item => item.id === prior);
      const saved = localMode ? currentRow?.draft : loadServerDrafts()[draftKey(prior)];
      const dirtyReply = replyText.value.trim() !== (saved?.body || "") ||
        (Boolean(replyText.value.trim()) && tplSel.value !== (saved?.templateName || ""));
      if (dirtyReply || whisperInput.value.trim() || logText.value.trim() || logFiles.length) {
        const discard = await askConfirm("Switch conversations and discard the unsaved text? Copy it first if you want to keep it.",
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
      markRead(row);
      toNewest();
      return; // Preserve the in-place composer instead of reloading it.
    }
    if (focus) {
      reader.dataset.threadView = "open";
      syncWaThreadAttr();
    }
    selected = row.id;
    if (switched) {
      setComposerMode("reply", true);
      clearLogForm();
      openMessage = "";
      freeFileUrls();
      for (const id of ["wa-thread-more", "wa-note-tools", "wa-reply-tools"]) $(id).open = false;
      tplSel.value = "";
      whisperInput.value = "";
      setNoteStatus();
      showTakeoverError();
      paintReplySaveError();
      setReplyState();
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
        setReplyFiles(messageFiles(row.draft));
      }
      if (focus) markRead(row);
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
  // An empty list hides the two panes, so the page shows one message and one next step.
  function paintNoChats() {
    if (!localMode) return;
    grid.hidden = triageBar.hidden = !rows.length;
    setInboxEmpty(!rows.length, "No conversations yet",
      "Add a person who wrote to you, or start a chat from a number. OmniSocial keeps the chat and prepares your replies.", "+ New conversation");
  }
  function enterLocalMode() {
    reader.removeAttribute("aria-busy");
    epoch++;
    localMode = true;
    triageFilter = "all";
    searchQuery = labelFilter = "";
    searchInput.value = "";
    clear();
    syncLocalButton();
    renderSavedReplies();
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
    paintNoChats();
    const first = rows.filter(row => !row.archived).sort((a, b) => (Date.parse(b.lastMessageAt) || 0) - (Date.parse(a.lastMessageAt) || 0))[0];
    if (first) void showThread(first);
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

  /* ---- Phone numbers. A WhatsApp link needs the full number with its country code. ---- */
  // Code, country, how many digits follow the code (least, most), an example.
  const COUNTRIES = [
    ["93", "Afghanistan", 9, 9], ["61", "Australia", 9, 9], ["973", "Bahrain", 8, 8], ["880", "Bangladesh", 10, 10],
    ["55", "Brazil", 10, 11], ["20", "Egypt", 9, 10], ["33", "France", 9, 9], ["49", "Germany", 6, 11],
    ["91", "India", 10, 10], ["62", "Indonesia", 8, 12], ["353", "Ireland", 7, 9], ["39", "Italy", 6, 11],
    ["962", "Jordan", 8, 9], ["254", "Kenya", 9, 9], ["965", "Kuwait", 8, 8], ["60", "Malaysia", 8, 10],
    ["52", "Mexico", 10, 10], ["977", "Nepal", 8, 10], ["31", "Netherlands", 9, 9], ["64", "New Zealand", 8, 10],
    ["234", "Nigeria", 8, 10], ["968", "Oman", 8, 8], ["92", "Pakistan", 10, 10], ["63", "Philippines", 8, 10],
    ["974", "Qatar", 8, 8], ["966", "Saudi Arabia", 8, 9], ["65", "Singapore", 8, 8], ["27", "South Africa", 9, 9],
    ["34", "Spain", 9, 9], ["94", "Sri Lanka", 9, 9], ["90", "Turkey", 10, 10], ["971", "United Arab Emirates", 8, 9],
    ["44", "United Kingdom", 9, 10], ["1", "United States and Canada", 10, 10]
  ];
  const ZONES = { Karachi: "92", Dubai: "971", Riyadh: "966", London: "44", Kolkata: "91", Calcutta: "91", Dhaka: "880", Qatar: "974", Kuwait: "965",
    Muscat: "968", Bahrain: "973", Istanbul: "90", Cairo: "20", Singapore: "65", Kuala_Lumpur: "60", Jakarta: "62", Lagos: "234", Nairobi: "254",
    Johannesburg: "27", Berlin: "49", Paris: "33", Madrid: "34", Rome: "39", Amsterdam: "31", Dublin: "353", Sydney: "61", Melbourne: "61" };
  const digitsOf = v => String(v || "").replace(/\D/g, "");
  const countryOf = full => COUNTRIES.filter(c => full.startsWith(c[0])).sort((a, b) => b[0].length - a[0].length)[0] || null;
  function fullNumber(phone) {
    const raw = String(phone || ""), digits = digitsOf(raw).replace(/^00/, "");
    // Ten digits or fewer without a plus is a local number: the country is a guess, so it is not used for a link.
    return /^[1-9]\d{7,14}$/.test(digits) && (/^\D*(\+|00)/.test(raw) || digits.length > 10) ? digits : "";
  }
  function samePhone(a, b) {
    const x = digitsOf(a).replace(/^0+/, ""), y = digitsOf(b).replace(/^0+/, "");
    if (x.length < 7 || y.length < 7) return false;
    return x === y || (Math.min(x.length, y.length) >= 8 && Math.abs(x.length - y.length) <= 3 && (x.endsWith(y) || y.endsWith(x)));
  }
  function phoneText(phone) {
    const full = fullNumber(phone), country = full && countryOf(full);
    if (!country) return full ? "+" + full : String(phone || "").trim();
    const rest = full.slice(country[0].length);
    return "+" + country[0] + " " + rest.slice(0, 3) + " " + rest.slice(3);
  }
  function guessCountry() {
    const chosen = appPrefs().inbox?.country; // Settings, Messages
    if (COUNTRIES.some(c => c[0] === chosen)) return chosen;
    const known = rows.map(r => fullNumber(r.phone)).find(Boolean) || fullNumber(waTools().link?.number);
    if (known && countryOf(known)) return countryOf(known)[0];
    let zone = "";
    try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch { /* The list still works. */ }
    return ZONES[zone.split("/").pop()] || (/^America\//.test(zone) ? "1" : "92");
  }
  function readNumber(raw, code) {
    const text = String(raw || "").trim();
    if (!text) return { error: "Enter the phone number." };
    if (/[^\d\s()+.\-\u200e\u202a-\u202e\u2011]/.test(text)) return { error: "Use digits only. This has a letter or a sign that is not part of a phone number." };
    let digits = digitsOf(text).replace(/^00/, ""), country;
    if (/^\D*(\+|00)/.test(text)) country = countryOf(digits);
    else {
      country = COUNTRIES.find(c => c[0] === code);
      if (!country) return { error: "Start with + and the country code, like +92 300 1234567." };
      const rest = digits.replace(/^0+/, "");
      digits = digits.startsWith(code) && digits.length > country[3] ? digits : code + rest;
    }
    if (country) {
      let rest = digits.slice(country[0].length);
      if (country[0] !== "39") rest = rest.replace(/^0+/, "");
      digits = country[0] + rest;
      const [, label, least, most] = country;
      if (rest.length < least || rest.length > most) {
        return { country: country[0], error: "A number in " + label + " has " + (least === most ? least : least + " to " + most) +
          " digits after +" + country[0] + ". This one has " + rest.length + "." };
      }
    }
    if (!/^[1-9]\d{7,14}$/.test(digits)) return { error: "A full number has 8 to 15 digits with its country code. Check this one again." };
    return { country: country?.[0] || "", full: digits, text: phoneText("+" + digits) };
  }

  /* ---- Small helpers ---- */
  const escH = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const notifyUndo = (msg, undo) => { if (typeof toast === "function") toast(msg, undo); };
  const localTime = d => new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  const UNSENT = ["local_preview", "template_preview"];
  const isUnsent = m => m?.direction === "outbound" && UNSENT.includes(m.status);
  const rowLabels = row => Array.isArray(row?.labels) ? row.labels.filter(w => typeof w === "string" && w.trim()) : [];
  const firstName = row => phonePattern.test(name(row)) ? "" : name(row).trim().split(/\s+/)[0];
  const withName = (text, row) => String(text || "").replace(/\s?\{name\}/gi, hit => {
    const who = row ? firstName(row) : "";
    return who ? (/^\s/.test(hit) ? " " : "") + who : "";
  });
  function waTools() {
    try {
      const raw = JSON.parse(localStorage.getItem("sm-wa-tools") || "{}");
      return raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    } catch { return {}; }
  }
  const hub = () => window.OmniWhatsAppHub;
  function paintLocalOnly() {
    reader.querySelectorAll("[data-wa-local]").forEach(el => { el.hidden = !localMode; });
    // Files and the links to WhatsApp belong to the chats on this device. The workspace inbox sends by itself.
    reader.classList.toggle("is-local", localMode);
  }
  function markRead(row) {
    if (!localMode || !row.unreadCount) return;
    if (saveLocalThreadChange(row, { unreadCount: 0 })) renderConversationList();
  }
  function repaintThread(row, toEnd = false) {
    if (selected !== row.id) return;
    const y = thread.scrollTop, stay = !toEnd && thread.scrollHeight - y - thread.clientHeight >= 40;
    renderMessages(getThreadMessages(row) || [], row.id);
    if (!stay) return;
    atNewest = false;
    thread.scrollTop = y;
    requestAnimationFrame(() => { thread.scrollTop = y; });
  }
  function repaintChat(row, toEnd = false) {
    repaintThread(row, toEnd);
    if (selected === row.id) paintThreadBar();
    paintReplyContext();
    renderConversationList();
  }
  const storageFull = "Browser storage is full or blocked. Nothing was changed.";

  // One dialog for the small forms of this page. Esc and Cancel close it and the focus goes back to where it was.
  function openDialog(heading, body, { submit = "Save", cancel = "Cancel", onSubmit } = {}) {
    const opener = document.activeElement, dlg = document.createElement("dialog");
    dlg.className = "ask wa-dialog";
    dlg.setAttribute("aria-labelledby", "wa-dialog-title");
    dlg.innerHTML = `<form class="ask-pad" novalidate><h3 id="wa-dialog-title" tabindex="-1"></h3><div class="wa-dialog-body">${body}</div>
      <p class="wa-dialog-error" role="alert"></p>
      <div class="ask-actions"><button type="button" class="ghost" data-wa-close>${escH(cancel)}</button>${submit ? `<button type="submit" class="btn">${escH(submit)}</button>` : ""}</div></form>`;
    dlg.querySelector("h3").textContent = heading;
    const q = sel => dlg.querySelector(sel), error = q(".wa-dialog-error");
    const api = { dlg, q, close: () => dlg.close(), fail(text, field) {
      error.textContent = text;
      dlg.querySelectorAll("[aria-invalid]").forEach(el => el.removeAttribute("aria-invalid"));
      if (field) { field.setAttribute("aria-invalid", "true"); field.focus(); }
    } };
    dlg.addEventListener("close", () => {
      dlg.remove();
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    });
    dlg.addEventListener("click", e => { if (e.target.closest("[data-wa-close]")) dlg.close(); });
    q("form").addEventListener("submit", e => { e.preventDefault(); api.fail(""); onSubmit?.(api); });
    q("form").addEventListener("input", () => api.fail(""));
    document.body.append(dlg);
    dlg.showModal();
    return api;
  }
  function phoneFields(value = "") {
    const full = fullNumber(value), current = full ? countryOf(full)?.[0] || "" : guessCountry();
    return `<div class="wa-phone"><div><label class="flabel" for="wa-p-code">Country</label><select id="wa-p-code">${
      COUNTRIES.map(c => `<option value="${c[0]}"${c[0] === current ? " selected" : ""}>${escH(c[1])} (+${c[0]})</option>`).join("")
    }<option value=""${current ? "" : " selected"}>Another country</option></select></div>
      <div><label class="flabel" for="wa-p-number">Phone number</label><input id="wa-p-number" type="tel" inputmode="tel" autocomplete="off" maxlength="24" aria-describedby="wa-p-hint"></div></div>
      <p class="wa-p-hint" id="wa-p-hint" role="status"></p>`;
  }
  // Returns a reader for the two phone fields. The hint shows the full number while the person types.
  function wirePhone(ui, value = "", extra = () => "") {
    const code = ui.q("#wa-p-code"), box = ui.q("#wa-p-number"), hint = ui.q("#wa-p-hint");
    box.value = value ? phoneText(value) : "";
    const read = () => box.value.trim() ? readNumber(box.value, code.value) : { empty: true };
    const paint = () => {
      const out = read();
      if (out.country && out.country !== code.value) code.value = out.country;
      hint.textContent = out.empty ? (code.value ? "Leave out the first 0. The country code is added for you." : "Start with + and the country code.")
        : out.error || extra(out) || "Full number: " + out.text;
      hint.classList.toggle("is-ok", Boolean(out.full));
    };
    code.addEventListener("change", paint);
    box.addEventListener("input", paint);
    paint();
    return { read, box, paint };
  }

  /* ---- Photos and files. The bytes live in their own small store; a message only keeps the name, type and size. ---- */
  const FILES_DB = "omnisocial-wa-files-v1", MAX_FILE = 50 * 1024 * 1024, MAX_FILES = 10;
  const messageFiles = m => Array.isArray(m?.files) ? m.files.filter(f => f && typeof f.id === "string" && typeof f.name === "string") : [];
  const fileKind = f => /^(image|video|audio)\//.exec(f.type || "")?.[1] || "document";
  const fileWords = files => !files.length ? "" : files.length > 1 ? files.length + " files" : (kinds[fileKind(files[0])] || "File") + ": " + files[0].name;
  const fileSize = n => n >= 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round((n || 0) / 1024)) + " KB";
  const chatFiles = row => [...messageFiles(row?.draft), ...(Array.isArray(row?.messages) ? row.messages : []).flatMap(messageFiles)];
  const fileUrls = new Map();
  let filesDb = null, openMessage = "";
  function openFiles() {
    if (filesDb) return filesDb;
    const opening = new Promise((done, fail) => {
      if (!window.indexedDB) return fail(new Error("No file storage"));
      const req = indexedDB.open(FILES_DB, 1);
      req.onupgradeneeded = () => req.result.createObjectStore("files", { keyPath: "id" });
      req.onsuccess = () => {
        req.result.onversionchange = () => { req.result.close(); filesDb = null; };
        done(req.result);
      };
      req.onerror = () => fail(req.error);
    });
    filesDb = opening;
    opening.catch(() => { filesDb = null; });
    return opening;
  }
  async function inFiles(mode, work) {
    const db = await openFiles();
    return new Promise((done, fail) => {
      const tx = db.transaction("files", mode), req = work(tx.objectStore("files"));
      tx.oncomplete = () => done(req?.result);
      tx.onerror = tx.onabort = () => fail(tx.error);
    });
  }
  const readFile = id => inFiles("readonly", box => box.get(id));
  // A deleted file waits a minute before it is really removed, so Undo can bring it back.
  function setGone(files, gone) {
    if (!files.length) return;
    void inFiles("readwrite", box => {
      for (const f of files) {
        const req = box.get(f.id);
        req.onsuccess = () => { if (req.result) box.put({ ...req.result, gone: gone ? Date.now() : 0 }); };
      }
    }).catch(() => {});
  }
  function sweepFiles() {
    void inFiles("readwrite", box => {
      const req = box.openCursor();
      req.onsuccess = () => {
        const at = req.result;
        if (!at) return;
        if (at.value.gone && Date.now() - at.value.gone > 60000) at.delete();
        at.continue();
      };
    }).catch(() => {});
  }
  async function purgeFiles() {
    freeFileUrls();
    /* One store for the whole browser: the chats of another workspace keep their files. */
    const others = (window.OmniWorkspaces?.hidden?.() || []).filter(([key]) => key.endsWith(LOCAL_KEY)).map(([, value]) => value).join("\n");
    if (others) return inFiles("readwrite", box => {
      const req = box.openKeyCursor();
      req.onsuccess = () => { const at = req.result; if (!at) return; if (!others.includes(at.primaryKey)) box.delete(at.primaryKey); at.continue(); };
      return req;
    }).then(() => true, () => false);
    try { (await openFiles()).close(); } catch { /* Nothing was stored. */ }
    filesDb = null;
    return new Promise(done => {
      const req = indexedDB.deleteDatabase(FILES_DB);
      req.onsuccess = () => done(true);
      req.onerror = req.onblocked = () => done(false);
    });
  }
  function freeFileUrls() {
    for (const url of fileUrls.values()) if (typeof url === "string") URL.revokeObjectURL(url);
    fileUrls.clear();
  }
  async function fileUrl(id) {
    if (typeof fileUrls.get(id) === "string") return fileUrls.get(id);
    const rec = await readFile(id).catch(() => null);
    if (!rec?.blob) return "";
    if (typeof fileUrls.get(id) !== "string") fileUrls.set(id, URL.createObjectURL(rec.blob));
    return fileUrls.get(id);
  }
  async function downloadFile(f) {
    const url = await fileUrl(f.id);
    if (!url) return notify("This file is not on this device");
    const link = document.createElement("a");
    link.href = url;
    link.download = f.name;
    link.click();
  }
  const canShare = files => {
    try { return Boolean(navigator.canShare?.({ files: files.map(f => new File(["x"], f.name, { type: f.type || "application/octet-stream" })) })); }
    catch { return false; }
  };
  async function shareFiles(files, text) {
    try {
      const found = (await Promise.all(files.map(f => readFile(f.id)))).filter(rec => rec?.blob);
      if (!found.length) return notify("These files are not on this device");
      await navigator.share({ files: found.map(rec => new File([rec.blob], rec.name, { type: rec.type || "application/octet-stream" })), ...(text ? { text } : {}) });
    } catch (error) {
      if (error?.name !== "AbortError") notify("Sharing did not work here. Download the file instead.");
    }
  }
  function showPhoto(f, url) {
    const ui = openDialog(f.name, `<img class="wa-photo-large" alt="">`, { submit: "Download", cancel: "Close", onSubmit: () => void downloadFile(f) });
    ui.dlg.classList.add("wa-photo-dialog");
    ui.q("img").src = url;
    ui.q("img").alt = f.name;
  }
  function renderFiles(files) {
    const box = node("div", null, "wa-msg-files");
    for (const f of files) {
      const kind = fileKind(f), item = node("div", null, "wa-msg-file is-" + kind);
      const holder = kind === "image" ? node("button", null, "wa-file-photo") : kind === "document" ? null : node(kind);
      if (holder) {
        if (kind === "image") { holder.type = "button"; holder.setAttribute("aria-label", "Open photo " + f.name); }
        else { holder.controls = true; holder.preload = "metadata"; holder.setAttribute("aria-label", f.name); }
        item.append(holder);
      }
      const line = node("div", null, "wa-file-line"), words = node("span", null, "wa-file-name");
      const size = node("small", fileSize(f.size));
      words.append(node("b", f.name), size);
      const save = node("button", "Download", "ghost small");
      save.type = "button";
      save.setAttribute("aria-label", "Download " + f.name);
      save.addEventListener("click", () => void downloadFile(f));
      line.append(words, save);
      item.append(line);
      box.append(item);
      void fileUrl(f.id).then(url => {
        if (!item.isConnected) return;
        if (!url) {
          holder?.remove();
          save.remove();
          size.textContent = "Not on this device. Files stay in the browser where they were added.";
        } else if (kind === "image") {
          const img = node("img");
          img.src = url;
          img.alt = "";
          holder.append(img);
          holder.addEventListener("click", () => showPhoto(f, url));
        } else if (holder) holder.src = url;
      });
    }
    return box;
  }
  function paintChips(box, files, remove) {
    box.replaceChildren();
    box.hidden = !files.length;
    for (const f of files) {
      const item = node("li", null, "wa-file-chip"), pic = node("span", fileKind(f) === "image" ? "" : (/\.(\w{1,4})$/.exec(f.name)?.[1] || "file").toUpperCase(), "wa-file-pic");
      const words = node("span", null, "wa-file-name"), drop = node("button", "×", "plain wa-file-x");
      words.append(node("b", f.name), node("small", fileSize(f.size)));
      drop.type = "button";
      drop.setAttribute("aria-label", "Remove " + f.name);
      drop.addEventListener("click", () => remove(f));
      item.append(pic, words, drop);
      box.append(item);
      if (fileKind(f) === "image") void fileUrl(f.id).then(url => {
        if (!url || !item.isConnected) return;
        const img = node("img");
        img.src = url;
        img.alt = "";
        pic.append(img);
      });
    }
  }
  function setReplyFiles(files) {
    replyFiles = files.slice(0, MAX_FILES);
    paintChips(replyFilesBox, replyFiles, f => changeFiles("reply", f));
  }
  function setLogFiles(files) {
    logFiles = files.slice(0, MAX_FILES);
    paintChips(logFilesBox, logFiles, f => changeFiles("log", f));
  }
  function changeFiles(target, gone) {
    const chat = selected, list = target === "log" ? logFiles : replyFiles, at = list.indexOf(gone);
    const put = files => {
      if (target === "log") setLogFiles(files);
      else { setReplyFiles(files); replyEditRevision++; queueDraftSave(); }
    };
    put(list.filter(f => f !== gone));
    setGone([gone], true);
    notifyUndo("File removed", () => {
      if (selected !== chat) return;
      const back = (target === "log" ? logFiles : replyFiles).slice();
      back.splice(at, 0, gone);
      setGone([gone], false);
      put(back);
    });
  }
  async function addFiles(list, target = "reply") {
    const row = rows.find(r => r.id === selected);
    if (!localMode || !row || !list.length) return;
    const say = text => { if (target === "log") showLogStatus(text); else paintReplySaveError(text); };
    const have = () => target === "log" ? logFiles : replyFiles, kept = [], problems = [];
    say("");
    for (const file of list) {
      const label = String(file.name || "Photo").slice(0, 120);
      if (have().length + kept.length >= MAX_FILES) { problems.push("A message can hold " + MAX_FILES + " files."); break; }
      if (!file.size) { problems.push(label + " is empty."); continue; }
      if (file.size > MAX_FILE) { problems.push(label + " is " + fileSize(file.size) + ". The limit here is 50 MB."); continue; }
      const rec = { id: "waf-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), name: label, type: String(file.type || "").slice(0, 100), size: file.size };
      try {
        await inFiles("readwrite", box => box.put({ ...rec, chat: row.id, blob: file, createdAt: Date.now(), gone: 0 }));
        kept.push(rec);
      } catch (error) {
        problems.push(error?.name === "QuotaExceededError" ? "The browser has no room for " + label + "." : label + " could not be stored in this browser.");
      }
    }
    if (selected !== row.id) return setGone(kept, true);
    if (kept.length) {
      if (target === "log") setLogFiles([...logFiles, ...kept]);
      else { setReplyFiles([...replyFiles, ...kept]); replyEditRevision++; queueDraftSave(); }
    }
    if (problems.length) say(problems.join(" "));
  }

  /* ---- One message: prepared here, sent by the person in WhatsApp, then marked. ---- */
  function messageActions(row, m, last, meta) {
    const parts = document.createDocumentFragment(), files = messageFiles(m), unsent = isUnsent(m), open = openMessage === m.id;
    const make = (act, text, cls = "ghost small") => {
      const b = node("button", text, cls);
      b.type = "button";
      b.dataset.msgAct = act;
      return b;
    };
    const foot = node("div", null, "wa-msg-foot");
    const send = () => [make("open", "Open in WhatsApp"), make("sent", "Mark as sent"), ...(files.length && canShare(files) ? [make("share", files.length > 1 ? "Share files" : "Share file")] : [])];
    const more = make("more", "", "plain wa-msg-more");
    more.setAttribute("aria-label", open ? "Close the message menu" : "More for this message");
    more.setAttribute("aria-expanded", String(open));
    more.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>';
    foot.append(meta, more);
    parts.append(foot);
    if (unsent && last && !open) {
      const acts = node("div", null, "wa-msg-acts");
      acts.append(...send());
      parts.append(acts);
    }
    if (open) {
      const acts = node("div", null, "wa-msg-acts");
      if (unsent) acts.append(...send(), make("edit", "Edit"));
      if (m.status === "marked_sent") acts.append(make("unsent", "Not sent yet"));
      if (m.body) acts.append(make("copy", "Copy text"));
      if (!unsent && files.length && canShare(files)) acts.append(make("share", "Share"));
      acts.append(make("delete", "Delete"));
      parts.append(acts);
    }
    return parts;
  }
  const changeMessage = (row, id, patch) => saveLocalThreadChange(row, { messages: row.messages.map(m => m.id === id ? { ...m, ...patch } : m) });
  function markSent(row, id, sent = true) {
    const m = rows.includes(row) && row.messages.find(x => x.id === id);
    if (!m || !changeMessage(row, id, sent ? { status: "marked_sent", sentAt: new Date().toISOString() }
      : { status: m.templateName ? "template_preview" : "local_preview", sentAt: "" })) return notify(storageFull);
    openMessage = "";
    if (selected === row.id) setReplyState();
    repaintChat(row);
    notify(sent ? "Marked as sent by you" : "Marked as not sent");
  }
  function dropMessage(row, id) {
    const at = row.messages.findIndex(m => m.id === id), gone = row.messages[at];
    if (at < 0) return null;
    if (!saveLocalThreadChange(row, { messages: row.messages.filter(m => m !== gone) })) { notify(storageFull); return null; }
    openMessage = "";
    repaintChat(row);
    return () => {
      if (!rows.includes(row)) return;
      const back = row.messages.slice();
      back.splice(at, 0, gone);
      setGone(messageFiles(gone), false);
      if (saveLocalThreadChange(row, { messages: back })) repaintChat(row);
    };
  }
  thread.addEventListener("click", e => {
    const b = e.target instanceof Element ? e.target.closest("[data-msg-act]") : null, id = b?.closest("[data-msg]")?.dataset.msg;
    const row = rows.find(r => r.id === selected), m = row?.messages?.find(x => x.id === id);
    if (!localMode || !m) return;
    const act = b.dataset.msgAct;
    if (act === "more") {
      openMessage = openMessage === id ? "" : id;
      repaintThread(row);
      const item = [...thread.querySelectorAll("[data-msg]")].find(li => li.dataset.msg === id);
      item?.scrollIntoView({ block: "nearest" });
      item?.querySelector('[data-msg-act="more"]')?.focus({ preventScroll: true });
    }
    if (act === "open") void openWhatsApp(row, m.body).then(ok => { if (ok) afterOpening(row, m); });
    if (act === "sent") markSent(row, id);
    if (act === "unsent") markSent(row, id, false);
    if (act === "copy" && typeof copyText === "function") copyText(m.body, "Message copied");
    if (act === "share") void shareFiles(messageFiles(m), m.body);
    if (act === "edit") {
      if (replyText.value.trim() || replyFiles.length) return notify("Save or clear the reply you are writing first");
      if (!dropMessage(row, id)) return;
      setComposerMode("reply");
      tplSel.value = "";
      replyText.value = m.body || "";
      setReplyFiles(messageFiles(m));
      replyEditRevision++;
      storeDraft();
      paintReplyGuard();
      replyText.focus();
    }
    if (act === "delete") {
      const undo = dropMessage(row, id);
      if (!undo) return;
      setGone(messageFiles(m), true);
      notifyUndo("Message deleted from this chat", undo);
      title.focus({ preventScroll: true });
    }
  });

  // The app cannot send. It opens the chat in WhatsApp with the text filled in, and the person presses Send there.
  async function openWhatsApp(row, text = "") {
    if (isOptedOut(row) && !await askConfirm(name(row) + " asked you to stop writing. Open the chat anyway?", { safeDefault: true, okLabel: "Open chat" })) return false;
    if (!fullNumber(row.phone) && !await editPerson(row, "WhatsApp needs the full number with its country code.")) return false;
    const full = fullNumber(row.phone);
    if (!full) return false;
    window.open("https://wa.me/" + full + (text ? "?text=" + encodeURIComponent(text) : ""), "_blank", "noopener");
    return true;
  }
  function setReplyAction(message, label, act) {
    setReplyState(message);
    const b = node("button", label, "ghost small");
    b.type = "button";
    b.addEventListener("click", act);
    replyState.append(b);
  }
  function afterOpening(row, m) {
    if (selected !== row.id || !isUnsent(m)) return;
    setComposerMode("reply", true);
    setReplyAction(messageFiles(m).length
      ? "A link cannot carry files. Add them in WhatsApp yourself, press Send, then mark it here."
      : "WhatsApp has the text. Press Send there, then mark it here.", "Mark as sent", () => markSent(row, m.id));
  }
  function saveLocalReply(row, body, mode) {
    const now = new Date().toISOString(), isTemplatePreview = mode === "template", files = replyFiles;
    const entry = {
      id: "r-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      conversationId: row.id,
      direction: "outbound",
      kind: files.length && !body ? fileKind(files[0]) : "text",
      mode,
      templateName: tplSel.value || "",
      body,
      ...(files.length ? { files } : {}),
      status: isTemplatePreview ? "template_preview" : "local_preview",
      timestamp: now
    };
    if (!saveLocalThreadChange(row, {
      draft: undefined,
      messages: [...(row.messages || []), entry],
      lastMessageAt: now,
      unreadCount: 0,
      archived: false,
      humanTakeover: true
    })) {
      paintReplySaveError("Reply not saved. Try Save reply again or copy your text before leaving.");
      notify("Reply not saved. Nothing was sent.");
      return null;
    }
    clearTimeout(draftTimer);
    draftTimer = 0;
    activeMeta.humanTakeover = true;
    showTakeoverError();
    paintReplySaveError();
    openMessage = "";
    replyText.value = "";
    setReplyFiles([]);
    setReplyState();
    repaintChat(row, true);
    return entry;
  }
  openWaBtn.addEventListener("click", async () => {
    const row = rows.find(r => r.id === selected), body = replyText.value.trim(), withFiles = replyFiles.length;
    if (!localMode || !row) return;
    flushDraft();
    if (!await openWhatsApp(row, body)) return;
    if (!body && !withFiles) return setReplyState("WhatsApp opened with this chat.");
    if (selected !== row.id) return;
    const entry = saveLocalReply(row, body, tplSel.value ? "template" : "text");
    if (entry) afterOpening(row, entry);
  });
  attachBtn.addEventListener("click", () => { fileTarget = "reply"; fileInput.click(); });
  $("wa-log-attach").addEventListener("click", () => { fileTarget = "log"; fileInput.click(); });
  fileInput.addEventListener("change", () => {
    const list = [...fileInput.files], target = fileTarget;
    fileInput.value = "";
    void addFiles(list, target);
  });
  for (const [box, target] of [[replyText, "reply"], [logText, "log"]]) {
    box.addEventListener("paste", e => {
      const list = [...(e.clipboardData?.files || [])];
      if (!localMode || !list.length) return;
      e.preventDefault();
      void addFiles(list, target);
    });
  }
  composerDock.addEventListener("dragover", e => {
    if (localMode && e.dataTransfer?.types?.includes("Files")) { e.preventDefault(); composerDock.classList.add("is-drop"); }
  });
  composerDock.addEventListener("dragleave", e => { if (!composerDock.contains(e.relatedTarget)) composerDock.classList.remove("is-drop"); });
  composerDock.addEventListener("drop", e => {
    composerDock.classList.remove("is-drop");
    const list = [...(e.dataTransfer?.files || [])];
    if (!localMode || !list.length) return;
    e.preventDefault();
    void addFiles(list, composerDock.dataset.waComposerMode === "log" ? "log" : "reply");
  });

  /* ---- What they wrote. WhatsApp does not hand messages to this page, so the person logs them. ---- */
  const OPT_OUT = /^\s*(stop|unsubscribe|band karo|mat bhejo)\s*[.!]?\s*$/i, OPT_IN = /^\s*start\s*[.!]?\s*$/i;
  const ownOptOutWords = () => (Array.isArray(waTools().optOut) ? waTools().optOut : []).filter(w => typeof w === "string" && w.trim());
  const isOptOutText = text => OPT_OUT.test(text) || ownOptOutWords().some(w => w.trim().toLowerCase() === String(text).trim().toLowerCase());
  const isOptedOut = (row, contactOf = savedContact) => Boolean(row && (row.optedOut || contactOf(row)?.optedOut));
  // The chat and its contact always say the same.
  function syncOptOut(row, on) {
    const contact = savedContact(row), before = contact && !contact.optedOut ? contact.stage : row.stageBefore || "";
    if (!saveLocalThreadChange(row, { optedOut: on, optedOutAt: on ? row.optedOutAt || new Date().toISOString() : "", stageBefore: before })) { notify(storageFull); return false; }
    if (contact && Boolean(contact.optedOut) !== on) window.OmniContacts.moveStage(contact.id, on ? "opted_out" : before || "lead", "WhatsApp");
    return true;
  }
  function showLogStatus(text = "") {
    logStatus.hidden = !text;
    logStatus.textContent = text;
  }
  function clearLogForm() {
    logText.value = logWhen.value = "";
    setGone(logFiles, true);
    setLogFiles([]);
    showLogStatus();
  }
  function addReceived(row, body, files = [], at = new Date()) {
    const first = !(row.messages || []).some(m => m.direction === "inbound");
    const entry = { id: "m-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), conversationId: row.id, direction: "inbound",
      kind: files.length && !body ? fileKind(files[0]) : "text", body, ...(files.length ? { files } : {}), status: "received", timestamp: at.toISOString() };
    const messages = [...(row.messages || []), entry].sort((a, b) => (Date.parse(a.timestamp) || 0) - (Date.parse(b.timestamp) || 0));
    if (!saveLocalThreadChange(row, { messages, lastMessageAt: messages[messages.length - 1].timestamp, unreadCount: 0, archived: false })) return null;
    // A new message opens the chat again.
    if (isRowResolved(row)) {
      setConvMeta(row.id, { resolved: false });
      if (selected === row.id) activeMeta.resolved = false;
    }
    if (isOptOutText(body)) return { entry, optedOut: syncOptOut(row, true) };
    if (OPT_IN.test(body) && isOptedOut(row)) return { entry, optedIn: syncOptOut(row, false) };
    return { entry, hit: isOptedOut(row) ? null : pickRule(body, { first }) };
  }
  function suggestRule(row, hit) {
    if (!hit?.reply || replyText.value.trim()) return;
    setReplyAction("Your " + hit.label + " fits this message.", "Use it", () => {
      replyText.value = withName(hit.reply, row);
      replyEditRevision++;
      setReplyState();
      queueDraftSave();
      paintReplyGuard();
      replyText.focus();
    });
  }
  logForm.addEventListener("submit", e => {
    e.preventDefault();
    const row = rows.find(r => r.id === selected), body = logText.value.trim(), typed = logWhen.value ? new Date(logWhen.value) : new Date();
    if (!localMode || !row) return;
    if (!body && !logFiles.length) { showLogStatus("Write or paste what they sent you."); return logText.focus(); }
    if (Number.isNaN(typed.getTime()) || typed > new Date(Date.now() + 60000)) { showLogStatus("Pick the time you received it. It cannot be in the future."); return logWhen.focus(); }
    // The field has no seconds, so a message logged now keeps the real time and stays the newest.
    const at = Math.abs(Date.now() - typed) < 120000 ? new Date() : typed;
    const out = addReceived(row, body, logFiles, at);
    if (!out) return showLogStatus("The message was not saved. Browser storage is full or blocked.");
    logFiles = [];
    clearLogForm();
    setComposerMode("reply");
    repaintChat(row, true);
    suggestRule(row, out.hit);
    notify(out.optedOut ? name(row) + " opted out. This chat and the contact are marked." : out.optedIn ? name(row) + " can be written to again" : "Message added to the chat");
  });

  /* ---- Details of one chat ---- */
  const STAGES = nameStages([["lead", "Lead"], ["qualified", "Qualified"], ["proposal", "Proposal"], ["customer", "Customer"], ["opted_out", "Opted out"]]);
  const SUGGESTED_LABELS = ["New lead", "Hot lead", "Customer", "Follow-up", "Waiting for payment"];
  const allLabels = () => [...new Set(rows.flatMap(rowLabels))].sort((a, b) => a.localeCompare(b));
  function paintLabelFilter() {
    const words = localMode ? allLabels() : [];
    if (!words.includes(labelFilter)) labelFilter = "";
    labelFilterSel.hidden = !words.length;
    labelFilterSel.replaceChildren(new Option("All labels", ""), ...words.map(w => new Option(w, w)));
    labelFilterSel.value = labelFilter;
  }
  labelFilterSel.addEventListener("change", () => { labelFilter = labelFilterSel.value; renderConversationList(); });
  function paintChatDetails(row) {
    const contact = localMode && row ? savedContact(row) : null, stage = STAGES.find(x => x[0] === contact?.stage)?.[1] || "";
    threadFacts.replaceChildren();
    for (const [text, cls] of localMode && row ? [[row.phone ? phoneText(row.phone) : "No number yet", ""], [stage, "wa-chip-pill"], ...rowLabels(row).map(w => [w, "wa-chip-pill"])] : []) {
      if (text && text !== name(row)) threadFacts.append(node("span", text, cls));
    }
    paintStrips(row);
    if (!localMode || !row) return;
    stageSel.replaceChildren(...(contact ? [] : [new Option("Not in Contacts yet", "")]), ...STAGES.map(([v, l]) => new Option(l, v)));
    stageSel.value = contact?.stage || "";
    labelChips.replaceChildren(...rowLabels(row).map(word => {
      const b = node("button", word + " ×", "wa-chip-pill");
      b.type = "button";
      b.dataset.waUnlabel = word;
      b.setAttribute("aria-label", "Remove label " + word);
      return b;
    }));
    labelList.replaceChildren(...[...new Set([...allLabels(), ...SUGGESTED_LABELS])].filter(w => !rowLabels(row).includes(w)).map(w => new Option(w, w)));
    const say = (act, text) => { $("wa-thread-more").querySelector('[data-wa-chat="' + act + '"]').textContent = text; };
    say("archive", row.archived ? "Take out of the archive" : "Archive");
    say("optout", isOptedOut(row) ? "Remove the opt-out" : "Mark as opted out");
  }
  // Short notes above the messages: asked to stop, archived, a reminder.
  function paintStrips(row) {
    strips.replaceChildren();
    if (!localMode || !row) return;
    const add = (text, cls, buttons) => {
      const box = node("div", null, "wa-strip " + cls);
      box.append(node("p", text));
      for (const [label, act] of buttons) {
        const b = node("button", label, "ghost small");
        b.type = "button";
        b.addEventListener("click", act);
        box.append(b);
      }
      strips.append(box);
    };
    if (isOptedOut(row)) add("Asked you to stop writing" + (row.optedOutAt ? " on " + date(row.optedOutAt) : "") + ". Write only if they ask again.", "is-warn", [["Remove opt-out", () => chatAct("optout")]]);
    if (row.archived) add("This chat is archived.", "", [["Take out", () => chatAct("archive")]]);
    for (const it of (hub()?.followups?.(row.id) || []).slice(0, 2)) {
      const due = Date.parse(it.at || "") <= Date.now();
      add((due ? "Reminder due: " : "Reminder for " + date(it.at) + (it.msg ? ": " : "")) + (it.msg || (due ? "write to " + name(row) : "")), due ? "is-warn" : "", [
        ["Change", () => remind(row, it)],
        ["Done", () => { hub().doneFollowup(it.id); }]
      ]);
    }
  }
  document.addEventListener("wa-followups-change", () => { const row = rows.find(r => r.id === selected); if (row) paintStrips(row); });
  stageSel.addEventListener("change", () => {
    const row = rows.find(r => r.id === selected), stage = stageSel.value, crm = window.OmniContacts;
    if (!localMode || !row || !stage || !crm) return;
    const contact = savedContact(row);
    if (stage === "opted_out" || contact?.optedOut || row.optedOut) saveLocalThreadChange(row, { optedOut: stage === "opted_out", optedOutAt: stage === "opted_out" ? new Date().toISOString() : "" });
    if (contact) crm.moveStage(contact.id, stage, "WhatsApp");
    else {
      const res = crm.saveManualSource({ ...contactPayload(row), stage, note: "Added from a WhatsApp chat" });
      if (!res?.ok) notify("Could not save to Contacts. Check browser storage and try again.");
      else { saveLocalThreadChange(row, { contactId: res.id }); notify("Saved to Contacts"); }
    }
    paintThreadBar();
    renderConversationList();
  });
  function setLabels(row, labels) {
    if (!saveLocalThreadChange(row, { labels })) return notify(storageFull);
    paintChatDetails(row);
    renderConversationList();
  }
  function addLabel() {
    const row = rows.find(r => r.id === selected), word = labelInput.value.trim().replace(/\s+/g, " ").slice(0, 30);
    if (!localMode || !row) return;
    if (!word) return labelInput.focus();
    const have = rowLabels(row);
    if (have.length >= 10) return notify("A chat can have 10 labels");
    const known = allLabels().find(w => w.toLowerCase() === word.toLowerCase()) || word;
    labelInput.value = "";
    if (!have.includes(known)) setLabels(row, [...have, known]);
    labelInput.focus();
  }
  $("wa-label-add").addEventListener("click", addLabel);
  labelInput.addEventListener("keydown", e => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); addLabel(); } });
  labelChips.addEventListener("click", e => {
    const word = e.target.closest?.("[data-wa-unlabel]")?.dataset.waUnlabel, row = rows.find(r => r.id === selected);
    if (!word || !row) return;
    setLabels(row, rowLabels(row).filter(w => w !== word));
    labelInput.focus();
  });
  document.addEventListener("click", e => {
    const more = $("wa-thread-more");
    if (more.open && !more.contains(e.target) && e.target.isConnected && !document.querySelector("dialog[open]")) more.open = false;
  });
  $("wa-thread-more").addEventListener("toggle", () => { reader.querySelector(".wa-thread-options").scrollTop = 0; });
  function closeThread() {
    delete reader.dataset.threadView;
    syncWaThreadAttr();
  }
  function chatAct(act) {
    const row = rows.find(r => r.id === selected);
    if (!localMode || !row) return;
    $("wa-thread-more").open = false;
    if (act === "remind") return remind(row);
    if (act === "edit") return void editPerson(row);
    if (act === "export") return saveText("WhatsApp chat with " + name(row) + ".txt", chatAsText(row));
    if (act === "unread") {
      if (!saveLocalThreadChange(row, { unreadCount: 1 })) return notify(storageFull);
      closeThread();
      renderConversationList();
      return notify("Marked as unread");
    }
    if (act === "optout") {
      const on = !isOptedOut(row);
      if (!syncOptOut(row, on)) return;
      repaintChat(row);
      return notify(on ? "Marked as opted out" : "Opt-out removed");
    }
    if (act === "archive") {
      const on = !row.archived, flip = v => { if (rows.includes(row) && saveLocalThreadChange(row, { archived: v })) repaintChat(row); };
      flip(on);
      if (on) closeThread();
      return notifyUndo(on ? "Chat archived" : "Chat is back in the list", () => flip(!on));
    }
    if (act === "delete") removeChat(row);
  }
  $("wa-thread-more").addEventListener("click", e => {
    const act = e.target.closest?.("[data-wa-chat]")?.dataset.waChat;
    if (act) chatAct(act);
  });
  function removeChat(row) {
    flushDraft();
    const at = rows.indexOf(row), next = rows.filter(r => r !== row);
    if (at < 0 || !saveLocalThreads(next)) return notify(storageFull);
    const key = metaScopeKey(row.id), meta = threadMetaMap[key], files = chatFiles(row), reminders = hub()?.takeFollowups?.(row.id) || [];
    rows = next;
    delete threadMetaMap[key];
    saveThreadMeta();
    setGone(files, true);
    resetThread();
    renderConversationList();
    paintNoChats();
    const other = rows.find(r => !r.archived);
    if (other) void showThread(other);
    (newLocalBtn.offsetParent ? newLocalBtn : searchInput).focus({ preventScroll: true });
    notifyUndo("Chat with " + name(row) + " deleted", () => {
      if (!localMode || rows.includes(row)) return;
      const back = rows.slice();
      back.splice(at, 0, row);
      if (!saveLocalThreads(back)) return notify(storageFull);
      rows = back;
      if (meta) { threadMetaMap[key] = meta; saveThreadMeta(); }
      setGone(files, false);
      hub()?.putFollowups?.(reminders);
      renderConversationList();
      paintNoChats();
      void showThread(row, true);
    });
  }

  /* ---- Dialogs: new chat, name and number, reminder, import ---- */
  const chatWith = (phone, except) => fullNumber(phone) && rows.find(r => r !== except && samePhone(r.phone, phone));
  const roomForChat = () => {
    if (rows.length < MAX_LOCAL_THREADS) return true;
    notify("This page keeps " + MAX_LOCAL_THREADS + " chats. Export and delete an old one first.");
    return false;
  };
  function addChat({ label, phone = "", contactId = "", messages = [] }) {
    if (!roomForChat()) return null;
    const id = "local-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), now = new Date().toISOString();
    const row = { id, displayName: label || phoneText(phone), ...(phone ? { phone } : {}), ...(contactId ? { contactId } : {}),
      assignee: "", humanTakeover: false, resolved: false, unreadCount: 0, lastMessageAt: messages[messages.length - 1]?.timestamp || now, whisperNotes: [],
      messages: messages.map(m => ({ ...m, conversationId: id })) };
    if (!saveLocalThreads([row, ...rows])) { status.textContent = "Could not save the conversation. Check browser storage and try again."; return null; }
    rows = [row, ...rows];
    status.textContent = localNotice;
    triageFilter = "all";
    searchQuery = labelFilter = "";
    searchInput.value = "";
    paintNoChats();
    renderConversationList();
    return row;
  }
  function fillReply(row, text) {
    if (!text || selected !== row.id) return;
    setComposerMode("reply");
    if (replyText.value.trim() && replyText.value.trim() !== text) return notify("You have an unsent reply in this chat. The new text was not added.");
    replyText.value = text;
    replyEditRevision++;
    queueDraftSave();
    paintReplyGuard();
  }
  function newConversation(prefill = {}) {
    if (!localMode || !roomForChat()) return;
    let contact = null;
    const people = (window.OmniContacts?.load?.() || []).filter(c => digitsOf(c.phone).length >= 7);
    const ui = openDialog("New conversation", `
      <fieldset class="wa-choice"><legend>Who is it?</legend>
        <label><input type="radio" name="wa-from" value="number" checked><span>Type a number</span></label>
        <label><input type="radio" name="wa-from" value="contact"><span>Pick from Contacts</span></label></fieldset>
      <div data-pane="number">${phoneFields(prefill.phone)}
        <label class="flabel" for="wa-new-name">Name</label><input id="wa-new-name" maxlength="80" autocomplete="off" placeholder="How you know them"></div>
      <div data-pane="contact" hidden><input type="search" id="wa-new-search" aria-label="Search contacts" placeholder="Search by name or number" autocomplete="off">
        <div class="wa-people" id="wa-new-people" role="group" aria-label="Contacts with a number"></div></div>
      <fieldset class="wa-choice"><legend>Who writes first?</legend>
        <label><input type="radio" name="wa-who" value="them" checked><span>They wrote to me</span></label>
        <label><input type="radio" name="wa-who" value="me"><span>I write first</span></label></fieldset>
      <label class="flabel" for="wa-new-text" id="wa-new-label">Their message</label>
      <textarea id="wa-new-text" rows="3" maxlength="4000"></textarea>
      <button type="button" class="plain wa-dialog-link" id="wa-new-import">Import a chat exported from WhatsApp</button>`,
    { submit: "Add conversation", onSubmit: () => {
      const who = ui.q('[name="wa-who"]:checked').value, text = ui.q("#wa-new-text").value.trim(), nameBox = ui.q("#wa-new-name");
      let phone = "", label = nameBox.value.trim(), contactId = "";
      if (picking()) {
        if (!contact) return ui.fail("Pick a person from the list.", ui.q("#wa-new-search"));
        const read = readNumber(contact.phone, guessCountry());
        phone = read.text || contact.phone;
        label = contact.name;
        contactId = contact.id;
      } else {
        const read = number.read();
        if (read.error) return ui.fail(read.error, number.box);
        if (read.empty && !label) return ui.fail("Enter a phone number or a name.", number.box);
        phone = read.text || "";
      }
      const known = chatWith(phone);
      if (!known && who === "them" && !text) return ui.fail("Write what they sent you, or choose “I write first”.", ui.q("#wa-new-text"));
      const row = known || addChat({ label, phone, contactId });
      if (!row) return ui.fail("The chat was not saved. Browser storage is full or blocked.");
      const got = who === "them" && text ? addReceived(row, text) : null;
      ui.close();
      void showThread(row, true).then(() => {
        if (selected !== row.id) return;
        if (got) { repaintChat(row, true); suggestRule(row, got.hit); }
        if (who === "me") { setComposerMode("reply"); fillReply(row, text); }
      });
      notify(known ? "You already had this chat. It is open now." : "Conversation added");
    } });
    const picking = () => ui.q('[name="wa-from"]:checked').value === "contact";
    const number = wirePhone(ui, prefill.phone, out => { const has = chatWith("+" + out.full); return has ? "You already have a chat with this number: " + name(has) + "." : ""; });
    ui.q("#wa-new-name").value = prefill.name || "";
    if (prefill.note) ui.fail(prefill.note);
    const paintPeople = () => {
      const q = ui.q("#wa-new-search").value.trim().toLowerCase(), box = ui.q("#wa-new-people");
      const found = people.filter(c => !q || c.name.toLowerCase().includes(q) || (digitsOf(q) && digitsOf(c.phone).includes(digitsOf(q)))).slice(0, 40);
      box.replaceChildren(...found.map(c => {
        const b = node("button", null, "wa-person");
        b.type = "button";
        b.dataset.id = c.id;
        b.setAttribute("aria-pressed", String(contact?.id === c.id));
        b.append(node("b", c.name), node("small", phoneText(c.phone) + (c.optedOut ? " · opted out" : "")));
        return b;
      }));
      if (!found.length) box.append(node("p", people.length ? "No contact matches." : "No contact has a phone number yet. Type the number instead.", "sub"));
    };
    ui.q("#wa-new-search").addEventListener("input", paintPeople);
    ui.q("#wa-new-people").addEventListener("click", e => {
      const id = e.target.closest("[data-id]")?.dataset.id;
      if (!id) return;
      contact = people.find(c => c.id === id);
      ui.q("#wa-new-people").querySelectorAll("[data-id]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.id === id)));
      ui.fail("");
    });
    ui.dlg.addEventListener("change", e => {
      if (e.target.name === "wa-from") {
        ui.q('[data-pane="number"]').hidden = picking();
        ui.q('[data-pane="contact"]').hidden = !picking();
        if (picking()) { paintPeople(); ui.q("#wa-new-search").focus(); } else number.box.focus();
      }
      if (e.target.name === "wa-who") ui.q("#wa-new-label").textContent = e.target.value === "me" ? "Your first message" : "Their message";
    });
    ui.q("#wa-new-import").addEventListener("click", () => { ui.close(); pickImport(); });
    number.box.focus();
  }
  // Resolves to true when the chat was saved.
  function editPerson(row, reason = "") {
    return new Promise(done => {
      let saved = false;
      const ui = openDialog("Name and number", `${reason ? `<p class="sub">${escH(reason)}</p>` : ""}
        <label class="flabel" for="wa-new-name">Name</label><input id="wa-new-name" maxlength="80" autocomplete="off">${phoneFields(row.phone)}`,
      { onSubmit: () => {
        const label = ui.q("#wa-new-name").value.trim(), read = number.read();
        if (read.error) return ui.fail(read.error, number.box);
        if (read.empty && (reason || !label)) return ui.fail(reason ? "Enter the phone number." : "Enter a name or a number.", number.box);
        const other = !read.empty && chatWith("+" + read.full, row);
        if (other) return ui.fail("Another chat has this number: " + name(other) + ".", number.box);
        if (!saveLocalThreadChange(row, { displayName: label || read.text, phone: read.text || "" })) return ui.fail(storageFull);
        saved = true;
        ui.close();
        if (selected === row.id) { title.textContent = name(row); threadAva.textContent = initialsFor(name(row)); }
        repaintChat(row);
        notify("Name and number saved");
      } });
      const number = wirePhone(ui, row.phone);
      ui.q("#wa-new-name").value = name(row);
      ui.dlg.addEventListener("close", () => done(saved));
      (reason ? number.box : ui.q("#wa-new-name")).focus();
    });
  }
  function remind(row, item = null) {
    if (!hub()?.saveFollowup) return notify("Reminders are not ready yet. Try again in a moment.");
    const start = localRules.followup && !localRules.followup.paused ? withName(localRules.followup.reply, row) : "";
    const later = (days, hour) => { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(hour, 0, 0, 0); return d; };
    const quick = [["In 1 hour", () => new Date(Date.now() + 3600000)], ["Tomorrow", () => later(1, 10)], ["In 3 days", () => later(3, 10)], ["Next week", () => later(7, 10)]];
    const ui = openDialog(item ? "Change the reminder" : "Remind me about " + name(row), `
      <div class="wa-quick" role="group" aria-label="Quick times">${quick.map((x, i) => `<button type="button" class="ghost small" data-quick="${i}">${x[0]}</button>`).join("")}</div>
      <label class="flabel" for="wa-re-when">When</label><input id="wa-re-when" type="datetime-local">
      <label class="flabel" for="wa-re-msg">Message to send then</label><textarea id="wa-re-msg" rows="3" maxlength="1000" placeholder="Leave empty if you only want the reminder"></textarea>
      <p class="sub">The reminder shows here and under the bell while OmniSocial is open. You send the message yourself.</p>`,
    { submit: item ? "Save changes" : "Set reminder", onSubmit: () => {
      const at = new Date(ui.q("#wa-re-when").value);
      if (Number.isNaN(at.getTime()) || at <= new Date()) return ui.fail("Pick a time in the future.", ui.q("#wa-re-when"));
      if (!hub().saveFollowup({ id: item?.id, chat: row.id, name: name(row), msg: ui.q("#wa-re-msg").value.trim(), at: at.toISOString(), label: item?.label || "Follow-up" })) {
        return ui.fail("The reminder was not saved. You have 200 of them, or browser storage is full.");
      }
      ui.close();
      notify("Reminder set for " + date(at));
    } });
    ui.q("#wa-re-when").value = localTime(item && Date.parse(item.at) > Date.now() ? new Date(item.at) : later(1, 10));
    ui.q("#wa-re-msg").value = item ? item.msg || "" : start;
    ui.dlg.addEventListener("click", e => {
      const at = e.target.closest("[data-quick]")?.dataset.quick;
      if (at) ui.q("#wa-re-when").value = localTime(quick[at][1]());
    });
  }

  /* ---- Chats in and out, in the text format WhatsApp itself exports ---- */
  function saveText(fileName, text) {
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" })), link = document.createElement("a");
    link.href = url;
    link.download = fileName.replace(/[\\/:*?"<>|]+/g, " ");
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify("Chat saved as a text file");
  }
  const two = n => String(n).padStart(2, "0");
  const chatAsText = row => (row.messages || []).map(m => {
    const d = new Date(m.timestamp || 0), files = messageFiles(m).map(f => f.name + " (file attached)");
    return two(d.getDate()) + "/" + two(d.getMonth() + 1) + "/" + d.getFullYear() + ", " + two(d.getHours()) + ":" + two(d.getMinutes()) + " - " +
      (m.direction === "outbound" ? "You" : name(row).replace(/:/g, " ")) + ": " + [...files, m.body].filter(Boolean).join("\n") + (isUnsent(m) ? " (not sent)" : "");
  }).join("\n") + "\n";
  function exportChats() {
    if (!rows.length) return notify("There are no chats to export yet");
    saveText("WhatsApp chats " + localTime(new Date()).slice(0, 10) + ".txt", rows.map(row => "=== " + name(row) + (row.phone ? ", " + phoneText(row.phone) : "") + " ===\n" + chatAsText(row)).join("\n"));
  }
  const EXPORT_LINE = /^[\u200e\u200f]?\[?(\d{1,4})[./-](\d{1,2})[./-](\d{1,4}),?\s+(\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?\s*([ap])?\.?\s?(?:m\.?)?\]?\s*(?:[-–]\s*)?(.*)$/i;
  function readExport(text) {
    const found = [];
    for (const line of String(text).replace(/\r/g, "").split("\n")) {
      const hit = EXPORT_LINE.exec(line);
      if (hit) found.push({ parts: hit.slice(1, 8), rest: hit[8].replace(/[\u200e\u200f]/g, "") });
      else if (found.length && line.trim()) found[found.length - 1].rest += "\n" + line;
    }
    const dayFirst = found.some(f => +f.parts[0] > 12) || !(found.some(f => +f.parts[1] > 12) || /^en-US/i.test(navigator.language || ""));
    return found.map(({ parts: [a, b, c, h, min, sec, half], rest }) => {
      const cut = /^([^:\n]{1,80}): ?([\s\S]*)$/.exec(rest);
      if (!cut) return null; // A line WhatsApp wrote itself, like the note about encryption.
      const [y, m, d] = a.length === 4 ? [a, b, c] : dayFirst ? [c, b, a] : [c, a, b];
      const hour = half ? (+h % 12) + (/p/i.test(half) ? 12 : 0) : +h;
      const at = new Date(+y < 100 ? 2000 + +y : +y, m - 1, +d, hour, +min, +(sec || 0));
      const body = cut[2].replace(/<?(media|image|video|audio|sticker|document|GIF) omitted>?/gi, "(photo or file, not part of the export)").trim();
      return Number.isNaN(at.getTime()) || !body ? null : { who: cut[1].trim(), body: body.slice(0, 4000), at };
    }).filter(Boolean);
  }
  function pickImport() {
    const box = document.createElement("input");
    box.type = "file";
    box.accept = ".txt,text/plain";
    box.id = "wa-import-input";
    box.hidden = true;
    box.setAttribute("aria-label", "Choose the exported chat");
    document.getElementById("wa-import-input")?.remove();
    document.body.append(box);
    box.addEventListener("change", async () => {
      const file = box.files[0];
      box.remove();
      if (!file) return;
      if (/\.zip$/i.test(file.name)) return notify("Open the zip first, then choose the .txt file inside it");
      if (file.size > 10 * 1024 * 1024) return notify("This file is over 10 MB. Export the chat again without media.");
      importChat(readExport(await file.text()), file.name);
    });
    box.click();
  }
  function importChat(messages, fileName) {
    const names = [...new Set(messages.map(m => m.who))];
    if (!messages.length) return notify("No WhatsApp messages found in this file. Export the chat again without media.");
    if (names.length > 2) return notify("This is a group chat. Only a chat with one person can be added.");
    if (!localMode) return;
    const fromFile = /chat with (.+?)\.txt$/i.exec(fileName)?.[1] || "", me = names.find(n => n === "You") || names.find(n => n !== fromFile) || names[0];
    const other = () => names.find(n => n !== ui.q("#wa-im-me").value) || fromFile || "WhatsApp contact";
    const ui = openDialog("Import a chat", `<p class="sub">${messages.length} messages found${messages.length > 200 ? ". The newest 200 are added" : ""}.</p>
      <label class="flabel" for="wa-im-me">Which name is you?</label><select id="wa-im-me">${names.map(n => `<option${n === me ? " selected" : ""}>${escH(n)}</option>`).join("")}<option value="">None of these</option></select>
      <p class="wa-p-hint" id="wa-im-who" role="status"></p>
      ${phoneFields()}`, { submit: "Import chat", onSubmit: () => {
      const read = number.read(), mine = ui.q("#wa-im-me").value;
      if (read.error) return ui.fail(read.error, number.box);
      const list = messages.slice(-200).map((m, i) => ({ id: "im-" + Date.now().toString(36) + "-" + i, direction: mine && m.who === mine ? "outbound" : "inbound", kind: "text",
        body: m.body, status: mine && m.who === mine ? "imported" : "received", timestamp: m.at.toISOString() }));
      const known = read.full && chatWith("+" + read.full);
      let row = known, added = list.length;
      if (known) {
        const have = new Set((known.messages || []).map(m => m.body + "|" + String(m.timestamp).slice(0, 16)));
        const fresh = list.filter(m => !have.has(m.body + "|" + m.timestamp.slice(0, 16))).map(m => ({ ...m, conversationId: known.id }));
        const merged = [...(known.messages || []), ...fresh].sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));
        added = fresh.length;
        if (!saveLocalThreadChange(known, { messages: merged, lastMessageAt: merged[merged.length - 1].timestamp })) return ui.fail(storageFull);
        repaintChat(known, true);
      } else row = addChat({ label: other(), phone: read.text || (phonePattern.test(other()) ? other() : ""), messages: list });
      if (!row) return ui.fail("The chat was not saved. Browser storage is full or blocked.");
      ui.close();
      void showThread(row, true);
      notify(added + (added === 1 ? " message" : " messages") + " added from the export");
    } });
    const number = wirePhone(ui, phonePattern.test(other()) ? other() : "");
    const paintWho = () => { ui.q("#wa-im-who").textContent = "The other person is " + other() + "."; };
    ui.q("#wa-im-me").addEventListener("change", paintWho);
    paintWho();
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

  newLocalBtn.addEventListener("click", () => { if (localMode) newConversation(); });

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
    const before = getWhisperNotes(row);
    const paintNotes = notes => {
      if (!localMode || !rows.includes(row)) return;
      setConvMeta(row.id, { whisperNotes: notes });
      if (selected === row.id) repaintThread(row);
      renderConversationList();
    };
    paintNotes(before.filter(n => n.id !== noteId));
    notifyUndo("Internal note removed", () => paintNotes(before));
  });

  // Editable Saved Replies library events
  function setSavedReplyFormOpen(open) {
    srAddBox.hidden = !open;
    srToggleBtn.setAttribute("aria-expanded", String(open));
    srToggleBtn.textContent = open ? "Hide form" : "New snippet";
    if (!open) editingSnippet = "";
    srSaveBtn.textContent = editingSnippet ? "Save changes" : "Save snippet";
    if (open) srTitle.focus();
  }
  srToggleBtn.addEventListener("click", () => {
    if (editingSnippet) srTitle.value = srTpl.value = srBody.value = "";
    setSavedReplyFormOpen(srAddBox.hidden);
  });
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
    const editing = savedReplies.some(x => x.id === editingSnippet) ? editingSnippet : "";
    if (!editing && savedReplies.length >= 100) { notify("You have 100 saved replies. Delete one first."); return; }
    const snippet = { id: editing || uid("sr"), title: titleVal.slice(0, 80), templateName: rawTpl, body: bodyVal.slice(0, 2000) };
    if (!persistSavedReplies(editing ? savedReplies.map(x => x.id === editing ? snippet : x) : [...savedReplies, snippet])) return;
    renderSavedReplies();
    paintReplyGuard();
    srTitle.value = "";
    srTpl.value = "";
    srBody.value = "";
    setSavedReplyFormOpen(false);
    notify(editing ? "Saved reply updated" : "Saved reply added");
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
      const row = rows.find(r => r.id === selected);
      const body = withName(item.body, row);
      const matchesExistingSnippet = savedReplies.some(x => withName(x.body, row).trim() === cur);
      replyEditRevision++;
      replyText.value = (!cur || matchesExistingSnippet) ? body : (replyText.value + "\n" + body);
      const csw = computeCsw(row);
      if (!localMode && csw.state === "closed" && item.templateName) {
        tplSel.value = item.templateName;
      }
      queueDraftSave();
      paintReplyGuard();
      setComposerMode("reply");
      replyText.focus();
      notify("Inserted " + item.title);
      return;
    }
    const editBtn = e.target.closest("[data-sr-edit]");
    if (editBtn) {
      const item = savedReplies.find(x => x.id === editBtn.dataset.srEdit);
      if (!item) return;
      editingSnippet = item.id;
      srTitle.value = item.title;
      srTpl.value = item.templateName;
      srBody.value = item.body;
      setSavedReplyFormOpen(true);
      return;
    }
    const delBtn = e.target.closest("[data-sr-delete]");
    if (delBtn) {
      const id = delBtn.dataset.srDelete;
      const removed = savedReplies.find(x => x.id === id), at = savedReplies.indexOf(removed);
      const next = savedReplies.filter(x => x.id !== id);
      if (!persistSavedReplies(next)) return;
      if (editingSnippet === id) srCancelBtn.click();
      if (removed && removed.templateName && tplSel.value === removed.templateName) {
        replyEditRevision++;
        tplSel.value = "";
      }
      renderSavedReplies();
      paintReplyGuard();
      notifyUndo("Saved reply removed", () => {
        if (!removed || savedReplies.some(x => x.id === id)) return;
        const back = savedReplies.slice();
        back.splice(at, 0, removed);
        if (persistSavedReplies(back)) { renderSavedReplies(); paintReplyGuard(); }
      });
    }
  });

  replyText.addEventListener("input", () => { replyEditRevision++; queueDraftSave(); });
  tplSel.addEventListener("change", () => {
    replyEditRevision++;
    const found = savedReplies.find(t => t.templateName && t.templateName === tplSel.value);
    if (found && found.body) replyText.value = found.body;
    queueDraftSave();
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

  /* Unsent text is kept per conversation while the person types, so there is no Draft button to remember. */
  let draftTimer = 0;
  function storeDraft() {
    const row = rows.find(r => r.id === selected);
    if (!row || (!localMode && !currentThread(row))) return false;
    const body = replyText.value.trim(), templateName = tplSel.value;
    const saved = localMode ? row.draft : loadServerDrafts()[draftKey(row.id)];
    const sameFiles = !localMode || messageFiles(saved).map(f => f.id).join() === replyFiles.map(f => f.id).join();
    if (sameFiles && (saved?.body || "") === body && (saved?.templateName || "") === (body ? templateName : "")) return true;
    if (localMode) {
      return saveLocalThreadChange(row, { draft: body || replyFiles.length
        ? { body, templateName, ...(replyFiles.length ? { files: replyFiles } : {}) } : undefined });
    }
    return body ? saveServerDraft(row.id, body) : clearServerDraft(row.id);
  }
  function flushDraft() {
    if (!draftTimer) return;
    clearTimeout(draftTimer);
    draftTimer = 0;
    const kept = storeDraft();
    if (!kept) paintReplySaveError("Your unsent text could not be saved. Copy it before you leave this conversation.");
    else {
      paintReplySaveError();
      // Keep the note about an AI suggestion on screen: it says what the answer is based on.
      if (!replyText.value.trim() && !replyFiles.length) setReplyState();
      else if (!replyState.textContent) setReplyState("Unsent text is saved in this conversation.");
    }
  }
  function queueDraftSave() {
    clearTimeout(draftTimer);
    draftTimer = setTimeout(flushDraft, 500);
  }
  function setReplyState(message = "", undo = null) {
    if (replyState.textContent === message && !undo) return;
    replyState.textContent = message;
    if (!undo) return;
    const back = node("button", "Undo", "plain small");
    back.type = "button";
    back.addEventListener("click", () => { undo(); setReplyState("Your text is back."); replyText.focus(); });
    replyState.append(back);
  }

  async function writeWithAi() {
    const row = rows.find(r => r.id === selected);
    if (!row || replyAiBtn.disabled) return;
    if (!localMode && !currentThread(row)) return notify("Open the conversation again, then try Reply with AI.");
    if (!window.OmniReplyAI) return notify("Reply with AI isn't ready yet. Try again in a moment.");
    const before = replyText.value, beforeTemplate = tplSel.value, label = replyAiBtn.querySelector("span");
    replyAiBtn.disabled = true;
    replyAiBtn.setAttribute("aria-busy", "true");
    label.textContent = "Writing…";
    try {
      const out = await window.OmniReplyAI.suggest({
        messages: getThreadMessages(row) || [], name: name(row), savedReplies, keywordRule: replyRuleFor(row), channel: "WhatsApp"
      });
      // The person may have opened another conversation or typed while the model was writing.
      if (selected !== row.id) return;
      if (replyText.value !== before) return setReplyState("You kept typing, so the suggestion was not added.");
      if (!out.text) return setReplyState(out.note);
      tplSel.value = "";
      replyText.value = out.text;
      replyEditRevision++;
      setReplyState(out.note, before.trim() && before.trim() !== out.text ? () => {
        replyText.value = before;
        tplSel.value = beforeTemplate;
        replyEditRevision++;
        paintReplyGuard();
        queueDraftSave();
      } : null);
      paintReplyGuard();
      queueDraftSave();
      replyText.focus();
      replyText.setSelectionRange(out.text.length, out.text.length);
    } catch {
      if (selected === row.id) setReplyState("The suggestion could not be written. Your text is unchanged. Try again.");
    } finally {
      replyAiBtn.disabled = false;
      replyAiBtn.removeAttribute("aria-busy");
      label.textContent = "Reply with AI";
    }
  }

  async function submitReply() {
    if (!selected) return;
    const body = replyText.value.trim();
    if (!body && !(localMode && replyFiles.length)) { replyText.focus(); notify("Write a reply first"); return; }
    const mode = tplSel.value ? "template" : "text";
    const row = rows.find(r => r.id === selected);
    if (!row) return;

    flushDraft();
    // Recompute on the actual click or keyboard submit, not just the one-minute display tick.
    paintCswPill();
    if (!paintReplyGuard()) return;

    if (localMode) {
      const saved = saveLocalReply(row, body, mode);
      if (saved) notify(mode === "template" ? "Template preview saved locally. Nothing was sent." : "Reply saved in this chat. Nothing was sent.");
      return saved;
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
          setReplyState();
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

  replyForm.addEventListener("submit", e => { e.preventDefault(); void submitReply(); });
  replyText.addEventListener("keydown", e => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); void submitReply(); }
  });
  replyAiBtn.addEventListener("click", () => void writeWithAi());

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
    if (localMode && res.id) saveLocalThreadChange(row, { contactId: res.id });
    if (isOptedOut(row)) syncOptOut(row, true);
    paintThreadBar();
    renderConversationList();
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
    countries: COUNTRIES.map(c => [c[0], c[1]]), // for Settings, Messages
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
      id: row.id, name: name(row), phone: row.phone || "", unread: unreadOf(row), optedOut: Boolean(row.optedOut), archived: Boolean(row.archived), contactId: row.contactId || "",
      inbound: (Array.isArray(row.messages) ? row.messages : []).filter(m => m?.direction === "inbound").map(m => String(m.body || ""))
    })),
    openThread(id, draft = "") {
      const row = rows.find(r => r.id === id);
      if (!row) return false;
      void showThread(row, true).then(() => {
        if (selected !== row.id || !draft) return;
        fillReply(row, draft);
        replyText.focus({ preventScroll: true });
      });
      return true;
    },
    // Opens the chat of a person, or starts one. Contacts and other pages call this through OmniWhatsAppHub.openChat.
    openFor({ name: label = "", phone = "", contactId = "", draft = "" } = {}) {
      if (!localMode) {
        searchQuery = searchInput.value = label || phone;
        renderConversationList();
        return false;
      }
      const read = phone ? readNumber(phone, guessCountry()) : {}, full = read.text || "";
      let row = (contactId && rows.find(r => r.contactId === contactId)) || (full && chatWith(full)) || (!phone && label && rows.find(r => name(r).toLowerCase() === label.toLowerCase()));
      if (!row && !full) {
        newConversation({ name: label, phone, note: phone ? read.error : "Add the phone number of " + (label || "this person") + "." });
        return false;
      }
      if (row && contactId && !row.contactId) saveLocalThreadChange(row, { contactId });
      row = row || addChat({ label, phone: full, contactId });
      if (!row) return false;
      if (row.archived) saveLocalThreadChange(row, { archived: false });
      void showThread(row, true).then(() => fillReply(row, withName(draft, row)));
      return true;
    },
    // The person says they sent this in WhatsApp themselves, for example from the broadcast list.
    recordSent({ phone = "", body = "" } = {}) {
      const row = localMode && rows.find(r => samePhone(r.phone, phone));
      if (!row || !body) return false;
      const now = new Date().toISOString(), entry = { id: "r-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), conversationId: row.id, direction: "outbound", kind: "text",
        mode: "text", templateName: "", body, status: "marked_sent", timestamp: now, sentAt: now };
      if (!saveLocalThreadChange(row, { messages: [...(row.messages || []), entry], lastMessageAt: now })) return false;
      repaintChat(row, true);
      return true;
    },
    showNewest: () => { if (selected) toNewest(); },
    onDevice: () => localMode || !backend.token,
    readNumber: (phone, code = "") => readNumber(phone, code || guessCountry()),
    phoneText,
    withName: (text, label) => withName(text, { displayName: label }),
    newConversation: () => newConversation(),
    pickImport: () => { if (localMode) pickImport(); },
    exportChats,
    purgeFiles,
    /* for the backup with files */
    fileStore: { all: () => inFiles("readonly", box => box.getAll()), put: rec => inFiles("readwrite", box => box.put(rec)) },
    rules: () => JSON.parse(JSON.stringify(localMode || workspaceRuleScope?.stamp ? localRules : readLocalRules().rules)),
    ruleList,
    tryRules: (text, options) => pickRule(text, options),
    addKeywordRule() {
      if (!localMode) return;
      if (ruleHasChanges()) { this.editRule(editingRule); ruleStatus.textContent = "Save this draft or discard your changes before adding another."; return; }
      let key = emptyRule(localRules.keyword) ? "keyword" : keywordKeys().find(k => emptyRule(localRules[k]));
      if (!key) {
        if (keywordKeys().length >= MAX_KEYWORDS) return notify("You have " + MAX_KEYWORDS + " keyword replies. Remove one first.");
        key = "kw:" + uid("r");
        localRules[key] = blankRule();
      }
      editingRule = key;
      paintLocalRule();
      this.editRule(key);
    },
    setRulePaused: (key, paused) => localRules[key] ? changeRules({ ...localRules, [key]: { ...localRules[key], paused } }) : false,
    moveRuleUp(key) {
      const keys = keywordKeys(), at = keys.indexOf(key);
      if (at < 1) return false;
      return changeRules({ ...localRules, [keys[at - 1]]: localRules[key], [key]: localRules[keys[at - 1]] });
    },
    // Returns a function that brings the reply back.
    deleteRule(key) {
      const before = JSON.parse(JSON.stringify(localRules)), next = JSON.parse(JSON.stringify(localRules)), more = keywordKeys().filter(k => k !== "keyword" && k !== key);
      if (key === "keyword" && more.length) { next.keyword = next[more[0]]; delete next[more[0]]; }
      else delete next[key];
      return changeRules(next) ? () => changeRules(before) : null;
    },
    editRule(kind) {
      if (ruleKind.value !== kind) {
        ruleKind.value = kind;
        ruleKind.dispatchEvent(new Event("change", { bubbles: true }));
      }
      $("wa-rule-preview").open = true;
      $("wa-rule-preview").scrollIntoView({ block: "nearest" });
      (isKeywordRule(kind) && !ruleKeyword.value ? ruleKeyword : ruleText).focus({ preventScroll: true });
    },
    /* Messages and Comments share this list of saved replies. */
    savedReplies: () => savedReplies.map(x => ({ ...x })),
    reloadSavedReplies: () => { savedReplies = loadSavedReplies(); renderSavedReplies(); paintReplyGuard(); },
    refresh: () => {
      savedReplies = loadSavedReplies();
      threadMetaMap = loadThreadMeta();
      renderSavedReplies();
      if (localMode) {
        rows = loadLocalThreads();
        loadLocalRules();
        paintLocalRule();
        const open = rows.find(r => r.id === selected);
        clearTimeout(draftTimer);
        draftTimer = 0;
        resetThread();
        renderConversationList();
        paintNoChats();
        if (open) void showThread(open);
      } else {
        updateNavBadge();
      }
    }
  };
  // "Clear all data" empties localStorage and reloads. The files go too, but only when nothing at all is left.
  window.addEventListener("pagehide", () => {
    try {
      if (localStorage.getItem(LOCAL_KEY)) flushDraft();
      if (!Object.keys(localStorage).some(k => /^(sm|wt)-/.test(k))) sessionStorage.setItem("wa-files-clear", "1");
    } catch { /* Storage is blocked, so there are no files either. */ }
  });
  try {
    if (sessionStorage.getItem("wa-files-clear")) { sessionStorage.removeItem("wa-files-clear"); void purgeFiles(); }
    else sweepFiles();
  } catch { /* Nothing to clean. */ }

  if (readerActive()) void enter();
  else {
    threadMetaMap = loadThreadMeta();
    if (!backend.token) {
      rows = loadLocalThreads();
      updateNavBadge();
    }
  }
  // Contacts and the Tools tab load after this file. The stage, opt-out and reminders of the open chat need them.
  document.addEventListener("DOMContentLoaded", () => setTimeout(() => {
    if (!localMode || !selected) return;
    paintThreadBar();
    renderConversationList();
  }, 0));
})();
