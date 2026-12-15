// Shared WhatsApp Inbox: workspace-scoped threads with unified triage & search,
// 24h CSW countdown, Oct 2026 monthly free service-message meter, billable template guard,
// editable saved replies, internal team whisper notes, human takeover/resume, and local workspace mode.
(() => {
  "use strict";

  const LOCAL_KEY = "sm-wa-local-threads";
  const SAVED_REPLIES_KEY = "sm-wa-saved-replies";
  const THREAD_META_KEY = "sm-wa-thread-meta";
  const SERVICE_METER_KEY = "sm-wa-service-meter";
  const SERVER_DRAFT_KEY = "sm-wa-server-drafts";

  const CSW_WINDOW_MS = 24 * 60 * 60 * 1000;
  const CSW_WARN_MS = 2 * 60 * 60 * 1000;
  const MONTHLY_FREE_SERVICE_LIMIT = 1000;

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
    <section class="panel wa-inbox" aria-labelledby="wa-inbox-title" id="wa-inbox">
      <header class="wa-inbox-head">
        <div>
          <h3 id="wa-inbox-title">Shared WhatsApp Inbox</h3>
          <p class="hintline" id="wa-inbox-sub">Assign threads to teammates, pause the bot when you step in, and reply once connected</p>
        </div>
        <div class="wa-inbox-tools">
          <label id="wa-inbox-workspace-label" hidden>Workspace <select id="wa-inbox-workspace"></select></label>
          <button type="button" class="ghost" id="wa-inbox-refresh" hidden>Refresh</button>
          <button type="button" class="ghost" id="wa-inbox-local-btn" aria-pressed="false">Open local workspace inbox</button>
        </div>
      </header>
      <p id="wa-inbox-status" role="status">Sign in to view your workspace inbox, or open the local workspace inbox to try assignments and takeover in this browser.</p>
      <div class="row" id="wa-inbox-cta-row">
        <button type="button" class="ghost" id="wa-inbox-signin" data-act="openSettings" data-ev="click">Open sign-in settings</button>
        <button type="button" class="ghost" id="wa-inbox-new-local" hidden>+ Add test conversation</button>
      </div>
      <div class="wa-thread-bar mt3" id="wa-meter-wrap" hidden>
        <span class="meta-text" id="wa-meter-label">0 / 1,000 free service messages/mo</span>
        <span class="meta-text" id="wa-meter-scope">Local estimate · Oct 2026 Meta tier · Resets monthly</span>
        <div class="wa-meter-bar" id="wa-meter-bar" role="progressbar" aria-label="Monthly free WhatsApp service messages" aria-valuemin="0" aria-valuemax="1000" aria-valuenow="0">
          <span class="wa-meter-fill ok" id="wa-meter-fill"></span>
        </div>
      </div>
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
        <section aria-labelledby="wa-inbox-list-title">
          <h4 id="wa-inbox-list-title">Conversations</h4>
          <ul id="wa-inbox-list" class="wa-inbox-list"></ul>
        </section>
        <section aria-labelledby="wa-inbox-thread-title">
          <h4 id="wa-inbox-thread-title" tabindex="-1">Conversation</h4>
          <div class="wa-thread-bar" id="wa-thread-bar" hidden>
            <label>Assigned to <select id="wa-assign-select" aria-label="Assign conversation to teammate"></select></label>
            <span class="mod-badge" id="wa-bot-badge">Automation active</span>
            <span class="mod-badge" id="wa-resolved-badge" hidden>Resolved</span>
            <span class="wa-csw-pill" id="wa-csw-pill" hidden></span>
            <button type="button" class="ghost small" id="wa-takeover-btn" aria-pressed="false">Take over</button>
            <button type="button" class="ghost small" id="wa-resolve-btn" aria-pressed="false">Resolve</button>
            <button type="button" class="plain" id="wa-log-contact-btn">Save to Contacts</button>
          </div>
          <p id="wa-inbox-thread-state" role="status">Select a conversation</p>
          <ol id="wa-inbox-thread" class="wa-inbox-thread"></ol>
          <div class="wa-whisper-note mt3" id="wa-whisper-box" hidden>
            <div class="wa-reply-row">
              <label class="flabel nomargin" for="wa-whisper-input">Internal team note</label>
              <span class="meta-text" id="wa-whisper-scope">Never sent to the customer · Local inbox only</span>
            </div>
            <textarea id="wa-whisper-input" placeholder="Leave a note for your team" aria-label="Internal team note"></textarea>
            <div class="wa-reply-row">
              <span class="meta-text">Private note — customers never see this</span>
              <button type="button" class="ghost small" id="wa-whisper-add-btn">Add internal note</button>
            </div>
          </div>
          <form class="wa-reply-box" id="wa-reply-form" hidden>
            <div class="mod-notice" id="wa-billing-guard" role="note" hidden></div>
            <div class="wa-reply-row">
              <select id="wa-template-select" aria-label="Reply mode or template"></select>
              <span class="meta-text" id="wa-reply-mode-hint">Connect the WhatsApp companion to send live replies</span>
            </div>
            <textarea id="wa-reply-text" placeholder="Reply to this customer" aria-label="WhatsApp reply message"></textarea>
            <div class="wa-reply-row">
              <button type="button" class="ghost small" id="wa-reply-draft-btn">Save draft</button>
              <button type="submit" class="btn" id="wa-reply-send-btn">Send reply</button>
            </div>
          </form>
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
                <textarea id="wa-sr-body" placeholder="Write the message you'll reuse"></textarea>
              </div>
              <div class="row">
                <button type="button" class="btn" id="wa-sr-save-btn">Save snippet</button>
                <button type="button" class="plain" id="wa-sr-cancel-btn">Cancel</button>
              </div>
            </div>
            <div id="wa-sr-list" class="list"></div>
          </div>
        </section>
      </div>
    </section>
  `;

  const page = $("s-whatsapp"), picker = $("wa-inbox-workspace"), label = $("wa-inbox-workspace-label");
  const refresh = $("wa-inbox-refresh"), signin = $("wa-inbox-signin"), grid = $("wa-inbox-grid");
  const localBtn = $("wa-inbox-local-btn"), newLocalBtn = $("wa-inbox-new-local");
  const list = $("wa-inbox-list"), thread = $("wa-inbox-thread"), title = $("wa-inbox-thread-title");
  const status = $("wa-inbox-status"), threadState = $("wa-inbox-thread-state");
  const threadBar = $("wa-thread-bar"), assignSel = $("wa-assign-select"), botBadge = $("wa-bot-badge");
  const resolvedBadge = $("wa-resolved-badge"), cswPill = $("wa-csw-pill");
  const takeoverBtn = $("wa-takeover-btn"), resolveBtn = $("wa-resolve-btn"), logContactBtn = $("wa-log-contact-btn");
  const replyForm = $("wa-reply-form"), tplSel = $("wa-template-select"), replyText = $("wa-reply-text");
  const replyDraftBtn = $("wa-reply-draft-btn"), replyHint = $("wa-reply-mode-hint");
  const billingGuard = $("wa-billing-guard");
  const meterWrap = $("wa-meter-wrap"), meterLabel = $("wa-meter-label"), meterScope = $("wa-meter-scope");
  const meterBar = $("wa-meter-bar"), meterFill = $("wa-meter-fill");
  const triageBar = $("wa-triage-bar"), triageButtonsWrap = $("wa-triage-buttons"), searchInput = $("wa-inbox-search");
  const whisperBox = $("wa-whisper-box"), whisperScope = $("wa-whisper-scope");
  const whisperInput = $("wa-whisper-input"), whisperAddBtn = $("wa-whisper-add-btn");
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
    local_preview: "Local preview (not sent)",
    template_preview: "Local template preview (not sent)",
    queued: "Queued",
    accepted: "Accepted by WhatsApp (delivery not confirmed)",
    sent: "Accepted by WhatsApp (delivery not confirmed)",
    dry_run: "Test reply (not sent)",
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
  let serviceMeter = null;
  let cswTimer = 0;
  const messagesCache = new Map();

  const auth = () => ({ token: backend.token, url: backend.url, workspace: workspaceId });
  const authorized = a => page.classList.contains("active") && a.token && a.token === backend.token &&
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

  function currentMonthKey(d = new Date()) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
  }
  function isoMonthKey(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? "" : currentMonthKey(d);
  }

  function loadServerDrafts() {
    try {
      const raw = JSON.parse(sessionStorage.getItem(SERVER_DRAFT_KEY) || "{}");
      return raw && typeof raw === "object" ? raw : {};
    } catch { return {}; }
  }
  function saveServerDraft(convId, text) {
    try {
      const all = loadServerDrafts();
      if (text) all[convId] = text;
      else delete all[convId];
      sessionStorage.setItem(SERVER_DRAFT_KEY, JSON.stringify(all));
    } catch {}
  }

  function loadSavedReplies() {
    try {
      const raw = localStorage.getItem(SAVED_REPLIES_KEY);
      if (raw === null) {
        const seeded = DEFAULT_SAVED_REPLIES.map(item => ({ ...item }));
        localStorage.setItem(SAVED_REPLIES_KEY, JSON.stringify(seeded));
        return seeded;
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
    try { localStorage.setItem(SAVED_REPLIES_KEY, JSON.stringify(savedReplies)); } catch {}
  }

  function loadThreadMeta() {
    try {
      const raw = JSON.parse(localStorage.getItem(THREAD_META_KEY) || "{}");
      return raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    } catch { return {}; }
  }
  function saveThreadMeta() {
    try { localStorage.setItem(THREAD_META_KEY, JSON.stringify(threadMetaMap)); } catch {}
  }
  function getConvMeta(convId) {
    const entry = threadMetaMap[convId];
    if (!entry || typeof entry !== "object") return { resolved: false, whisperNotes: [] };
    return {
      resolved: Boolean(entry.resolved),
      whisperNotes: Array.isArray(entry.whisperNotes)
        ? entry.whisperNotes.filter(n => n && typeof n.text === "string" && n.text.trim())
        : []
    };
  }
  function isRowResolved(row) {
    if (!row) return false;
    const meta = threadMetaMap[row.id];
    if (meta && typeof meta.resolved === "boolean") return meta.resolved;
    return Boolean(row.resolved);
  }
  function getWhisperNotes(row) {
    if (!row) return [];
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
    const prevNotes = row ? getWhisperNotes(row) : prev.whisperNotes;
    const next = {
      resolved: patch.resolved !== undefined ? Boolean(patch.resolved) : prevResolved,
      whisperNotes: patch.whisperNotes !== undefined ? patch.whisperNotes.slice(-50) : prevNotes
    };
    threadMetaMap[convId] = next;
    saveThreadMeta();
    if (localMode && row) {
      row.resolved = next.resolved;
      row.whisperNotes = next.whisperNotes;
      saveLocalThreads(rows);
    }
    return next;
  }

  function loadServiceMeter() {
    const month = currentMonthKey();
    try {
      const raw = JSON.parse(localStorage.getItem(SERVICE_METER_KEY) || "null");
      if (raw && typeof raw === "object" && raw.month === month) {
        return {
          month,
          localCount: Number.isSafeInteger(raw.localCount) && raw.localCount >= 0 ? raw.localCount : 0,
          serverCount: Number.isSafeInteger(raw.serverCount) && raw.serverCount >= 0 ? raw.serverCount : 0,
          countedIds: Array.isArray(raw.countedIds) ? raw.countedIds.filter(x => typeof x === "string").slice(-1500) : []
        };
      }
    } catch {}
    return { month, localCount: 0, serverCount: 0, countedIds: [] };
  }
  function saveServiceMeter() {
    if (!serviceMeter) return;
    try { localStorage.setItem(SERVICE_METER_KEY, JSON.stringify(serviceMeter)); } catch {}
  }
  function ensureFreshMeter() {
    const month = currentMonthKey();
    if (!serviceMeter || serviceMeter.month !== month) {
      serviceMeter = loadServiceMeter();
      saveServiceMeter();
    }
    return serviceMeter;
  }
  function recordServiceMessage(msgId, isLocal, timestamp) {
    const meter = ensureFreshMeter();
    if (timestamp && isoMonthKey(timestamp) !== meter.month) return false;
    const key = (isLocal ? "L:" : "S:") + String(msgId || uid("svc"));
    if (meter.countedIds.includes(key)) return false;
    meter.countedIds.push(key);
    if (meter.countedIds.length > 1500) meter.countedIds = meter.countedIds.slice(-1500);
    if (isLocal) meter.localCount += 1;
    else meter.serverCount += 1;
    saveServiceMeter();
    return true;
  }
  function reconcileLocalMeter(threads) {
    const meter = ensureFreshMeter();
    let changed = false;
    for (const r of threads) {
      if (!r || !Array.isArray(r.messages)) continue;
      for (const m of r.messages) {
        if (!m || m.direction !== "outbound") continue;
        if (m.status === "draft" || m.status === "template_preview" || m.mode === "template") continue;
        if (isoMonthKey(m.timestamp) !== meter.month) continue;
        if (recordServiceMessage(m.id, true, m.timestamp)) changed = true;
      }
    }
    if (changed) renderServiceMeter();
  }
  function reconcileServerMessages(messages) {
    const meter = ensureFreshMeter();
    let changed = false;
    for (const m of messages) {
      if (!m || m.direction !== "outbound") continue;
      if (m.mode === "template" || !["accepted","sent","delivered","read"].includes(m.status)) continue;
      if (isoMonthKey(m.timestamp) !== meter.month) continue;
      if (recordServiceMessage(m.id, false, m.timestamp)) changed = true;
    }
    if (changed) renderServiceMeter();
  }
  function activeServiceCount() {
    const meter = ensureFreshMeter();
    return localMode ? meter.localCount : meter.serverCount;
  }
  function renderServiceMeter() {
    const count = activeServiceCount();
    const pct = Math.min(100, (count / MONTHLY_FREE_SERVICE_LIMIT) * 100);
    const visualPct = count > 0 ? Math.max(2, Math.round(pct * 10) / 10) : 0;
    const prefix = localMode ? "Local estimate" : "Workspace estimate";

    meterLabel.textContent = count.toLocaleString("en") + " / 1,000 free service messages/mo";
    if (count >= MONTHLY_FREE_SERVICE_LIMIT) {
      meterScope.textContent = prefix + " · Free limit reached — extra replies bill at Meta's utility rate";
    } else if (count >= 800) {
      meterScope.textContent = prefix + " · Nearing the 1,000/mo free limit (Oct 2026 Meta tier)";
    } else {
      meterScope.textContent = prefix + " · Oct 2026 Meta tier · Resets monthly";
    }
    meterBar.setAttribute("aria-valuenow", String(count));
    meterFill.className = "wa-meter-fill " + (count >= MONTHLY_FREE_SERVICE_LIMIT ? "is-over" : count >= 800 ? "is-warn" : "ok");
    meterFill.style.width = visualPct + "%";
  }

  function syncLocalButton() {
    localBtn.textContent = localMode ? "Exit local inbox" : "Open local workspace inbox";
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
        displayName: "Sample inquiry — Brand lead",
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
            body: "Hi, saw your reel — can you share pricing for monthly content management?",
            status: "received",
            timestamp: new Date(Date.now() - 1800000).toISOString()
          }
        ]
      }
    ];
  }
  function saveLocalThreads(items) {
    try { localStorage.setItem(LOCAL_KEY, JSON.stringify(items.slice(0, 200))); } catch {}
  }

  function getThreadMessages(row) {
    if (!row) return null;
    if (localMode) return Array.isArray(row.messages) ? row.messages : [];
    return messagesCache.has(row.id) ? messagesCache.get(row.id) : null;
  }

  function computeCsw(row, explicitMessages = null) {
    const messages = explicitMessages !== null ? explicitMessages : getThreadMessages(row);
    let lastInboundMs = NaN;
    if (Array.isArray(messages)) {
      for (const m of messages) {
        if (!m || m.direction !== "inbound" || !m.timestamp) continue;
        const ms = Date.parse(m.timestamp);
        if (Number.isFinite(ms) && (!Number.isFinite(lastInboundMs) || ms > lastInboundMs)) {
          lastInboundMs = ms;
        }
      }
    }
    if (!Number.isFinite(lastInboundMs) && row && row.lastInboundAt) {
      const ms = Date.parse(row.lastInboundAt);
      if (Number.isFinite(ms)) lastInboundMs = ms;
    }

    if (!Number.isFinite(lastInboundMs)) {
      if (Array.isArray(messages)) {
        return {
          state: "closed",
          remainingMs: 0,
          shortLabel: "24h closed",
          pillLabel: localMode ? "24h window closed · No customer message yet · Local estimate" : "24h window closed · No customer message yet",
          pillCls: "is-closed"
        };
      }
      return {
        state: "unknown",
        remainingMs: null,
        shortLabel: "",
        pillLabel: "24h window · Open thread to check",
        pillCls: ""
      };
    }

    const remainingMs = (lastInboundMs + CSW_WINDOW_MS) - Date.now();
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
        pillLabel: "24h window: " + clock + " left" + (localMode ? " · Local estimate" : ""),
        pillCls: expiring ? "is-expiring" : "is-open"
      };
    }

    return {
      state: "closed",
      remainingMs: 0,
      shortLabel: "24h closed",
      pillLabel: "24h window closed · Template needed" + (localMode ? " · Local estimate" : ""),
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
      opt.textContent = "Template: " + item.title + " (billable)";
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

  function paintBillingGuard() {
    if (!selected) {
      billingGuard.hidden = true;
      billingGuard.textContent = "";
      return;
    }
    const row = rows.find(r => r.id === selected);
    const csw = computeCsw(row);
    const tplName = tplSel.value;
    const count = activeServiceCount();

    if (tplName) {
      billingGuard.hidden = false;
      billingGuard.textContent = localMode
        ? "Meta charges per delivered template (" + tplName + "), and live sends need owner approval. In local mode this only saves a preview — nothing is sent."
        : "Meta charges per delivered template (" + tplName + "), and live sends need owner approval first.";
      return;
    }
    if (csw.state === "closed") {
      billingGuard.hidden = false;
      billingGuard.textContent = localMode
        ? "The 24-hour reply window has closed. Outside 24 hours, Meta only allows a pre-approved billable template with owner approval. In local mode this only saves a preview."
        : "The 24-hour reply window has closed. To message this contact now, choose an approved billable Meta template — owner approval is needed before sending.";
      return;
    }
    if (count >= MONTHLY_FREE_SERVICE_LIMIT) {
      billingGuard.hidden = false;
      billingGuard.textContent = localMode
        ? "This local estimate has hit 1,000 free service messages for the month. Live messages past that limit bill at Meta's utility rate and need owner approval."
        : "You've reached 1,000 free service messages this month. Extra replies bill at Meta's utility rate and need owner approval before sending.";
      return;
    }
    billingGuard.hidden = true;
    billingGuard.textContent = "";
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
      const emps = JSON.parse(localStorage.getItem("sm-employees") || "[]");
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

  function matchesSearch(row, q) {
    if (!q) return true;
    const needle = q.toLowerCase();
    const parts = [name(row), row.phone || "", row.assignee || "", row.id || ""];
    const msgs = getThreadMessages(row);
    if (Array.isArray(msgs)) {
      for (const m of msgs) {
        if (m && typeof m.body === "string") parts.push(m.body);
      }
    }
    for (const n of getWhisperNotes(row)) parts.push(n.text);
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
      const emps = JSON.parse(localStorage.getItem("sm-employees") || "[]");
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

  function paintThreadBar() {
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
    botBadge.textContent = activeMeta.humanTakeover ? "Human handling · Bot paused" : "Automation active";
    botBadge.className = activeMeta.humanTakeover ? "mod-badge warn" : "mod-badge ok";
    resolvedBadge.hidden = !activeMeta.resolved;
    resolvedBadge.className = "mod-badge ok";
    takeoverBtn.textContent = activeMeta.humanTakeover ? "Resume automation" : "Take over";
    takeoverBtn.setAttribute("aria-pressed", String(activeMeta.humanTakeover));
    resolveBtn.textContent = activeMeta.resolved ? "Reopen" : "Resolve";
    resolveBtn.setAttribute("aria-pressed", String(activeMeta.resolved));
    whisperScope.textContent = localMode
      ? "Never sent to the customer · Local inbox only"
      : "Never sent to the customer · Saved in this browser";
    replyHint.textContent = localMode
      ? "Local mode — replies stay in this browser and aren't sent on WhatsApp"
      : "Sends through your connected WhatsApp companion";
    paintCswPill();
    paintBillingGuard();
  }

  function startCswTicker() {
    stopCswTicker();
    cswTimer = window.setInterval(() => {
      if (!page.classList.contains("active") || grid.hidden) return;
      if (selected) {
        paintCswPill();
        paintBillingGuard();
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

  function resetThread(message = "Select a conversation") {
    threadEpoch++;
    selected = "";
    activeMeta = { assignee: "", humanTakeover: false, resolved: false };
    thread.replaceChildren();
    title.textContent = "Conversation";
    threadState.textContent = message;
    whisperInput.value = "";
    replyText.value = "";
    tplSel.value = "";
    paintThreadBar();
  }
  function clear() {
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
    triageFilter = "all";
    searchQuery = "";
    searchInput.value = "";
    syncLocalButton();
    clear();
    picker.replaceChildren();
    label.hidden = refresh.hidden = signin.hidden = newLocalBtn.hidden = true;
    status.textContent = "";
  }
  function report(error) {
    if (error?.status === 403) return "You don’t have access to this WhatsApp inbox.";
    if (error?.status === 503) return "WhatsApp Inbox isn’t connected to this workspace. Ask a workspace owner to connect it, or try the local workspace inbox.";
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
        head.append(delBtn);
        item.append(head, node("p", n.text));
        parts.append(item);
        continue;
      }

      const m = entry.data;
      const item = node("li", null, m.direction === "outbound" ? "wa-msg-out" : "");
      const sender = m.direction === "outbound" ? "Your team" : "Customer";
      const tplLabel = m.templateName ? "Template: " + m.templateName : "";
      const receiptLabel = receipts[m.status] || m.status;
      item.append(node("p", [sender, tplLabel, date(m.timestamp), receiptLabel].filter(Boolean).join(" · "), "wa-inbox-message-meta"));
      if (m.kind && m.kind !== "text") item.append(node("p", (kinds[m.kind] || "Attachment") + " · Can't preview here"));
      if (typeof m.body === "string" && m.body) item.append(node("p", m.body));
      parts.append(item);
    }
    thread.append(parts);
  }

  function renderConversationList() {
    syncTriageUI();
    list.replaceChildren();
    const visible = rows.filter(row => matchesTriage(row, triageFilter) && matchesSearch(row, searchQuery));

    if (!visible.length) {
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
      const item = node("li"), button = node("button", null, "ghost");
      button.type = "button";
      button.dataset.conversation = row.id;
      button.append(node("strong", name(row)));
      if (isRowResolved(row)) button.append(node("span", "Resolved", "mod-badge ok"));
      if (row.assignee) button.append(node("span", "Assigned: " + row.assignee +
        (row.assigneeState === "inactive" ? " (inactive)" : ""), "mod-badge accent"));
      if (row.humanTakeover) button.append(node("span", "Human takeover", "mod-badge warn"));
      const csw = computeCsw(row);
      if (csw.shortLabel) {
        button.append(node("span", csw.shortLabel, "wa-csw-pill" + (csw.pillCls ? " " + csw.pillCls : "")));
      }
      const n = Number(row.unreadCount);
      if (!isRowResolved(row) && Number.isSafeInteger(n) && n > 0) button.append(node("span", n + " unread", "meta-text"));
      const noteCount = getWhisperNotes(row).length;
      if (noteCount > 0) button.append(node("span", noteCount + (noteCount === 1 ? " note" : " notes"), "meta-text"));
      const when = date(row.lastMessageAt);
      if (when) button.append(node("span", when, "meta-text"));
      button.addEventListener("click", () => showThread(row, true));
      item.append(button);
      parts.append(item);
    }
    list.append(parts);
    mark();
  }

  async function showThread(row, focus = false) {
    if (!idOk(row.id) || !rows.some(x => x.id === row.id)) return;
    const switched = selected !== row.id;
    selected = row.id;
    if (switched) {
      tplSel.value = "";
      whisperInput.value = "";
    }
    mark();
    title.textContent = name(row);
    if (focus) title.focus();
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
    threadState.textContent = "Loading conversation…";
    assignmentThreadReady = false;
    activeMeta = {
      assignee: row.assignee || "",
      assigneeMemberId: row.assigneeMemberId || null,
      assigneeState: row.assigneeState || null,
      humanTakeover: Boolean(row.humanTakeover),
      resolved
    };
    replyText.value = loadServerDrafts()[row.id] || "";
    paintThreadBar();
    try {
      const data = await beFetch(path);
      if (seq !== threadEpoch || !authorized(ctx) || selected !== row.id) return;
      if (!Array.isArray(data.messages)) throw new Error("Inbox response unavailable");
      const messages = data.messages.filter(m => m?.conversationId === row.id);
      messagesCache.set(row.id, messages);
      reconcileServerMessages(messages);
      if (data.meta) {
        activeMeta = {
          assignee: data.meta.assignee || "",
          assigneeMemberId: data.meta.assigneeMemberId || null,
          assigneeState: data.meta.assigneeState || null,
          humanTakeover: Boolean(row.botMuted),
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

  async function fetchList(restore = "") {
    localMode = false;
    newLocalBtn.hidden = true;
    const ctx = auth(), seq = ++epoch, path = route();
    clear();
    assignees = null;
    status.textContent = "Loading WhatsApp inbox…";
    try {
      const data = await beFetch(path);
      if (seq !== epoch || !authorized(ctx)) return;
      if (!Array.isArray(data.conversations)) throw new Error("Inbox response unavailable");
      assignees = Array.isArray(data.assignees) ? data.assignees.filter(m =>
        Number.isSafeInteger(m?.id) && m.id > 0 && typeof m.label === "string") : null;
      rows = data.conversations.filter(r => r && idOk(r.id));
      if (!rows.length) {
        status.textContent = "No WhatsApp conversations yet. New messages will show up here when you refresh.";
        return;
      }
      meterWrap.hidden = false;
      triageBar.hidden = false;
      grid.hidden = false;
      renderServiceMeter();
      renderConversationList();
      startCswTicker();
      status.textContent = rows.length + (rows.length === 1 ? " conversation" : " conversations");
      const row = rows.find(x => x.id === restore);
      if (row) void showThread(row);
    } catch (error) {
      if (seq === epoch && authorized(ctx)) status.textContent = report(error);
    }
  }

  function enterLocalMode() {
    epoch++;
    localMode = true;
    triageFilter = "all";
    searchQuery = "";
    searchInput.value = "";
    syncLocalButton();
    clear();
    rows = loadLocalThreads();
    saveLocalThreads(rows);
    reconcileLocalMeter(rows);
    newLocalBtn.hidden = false;
    meterWrap.hidden = false;
    triageBar.hidden = false;
    grid.hidden = false;
    status.textContent = "Local inbox mode — saved in this browser only. Try assigning teammates, human takeover, and drafts without sending live WhatsApp messages.";
    renderServiceMeter();
    renderConversationList();
    startCswTicker();
    if (rows[0]) void showThread(rows[0]);
    else threadState.textContent = "No conversations yet. Choose + Add test conversation above to create one.";
    window.OmniOverviewGrowth?.refresh();
  }

  async function enter() {
    leave();
    if (!page.classList.contains("active")) return;
    if (!backend.token) {
      status.textContent = "Sign in to view your workspace inbox, or open the local workspace inbox to try assignments and takeover in this browser.";
      signin.hidden = false;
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
      if (seq !== epoch || scope.token !== backend.token || scope.url !== backend.url || !page.classList.contains("active")) return;
      scope = auth();
    }
    if (seq !== epoch || !authorized(scope)) return;
    const choices = workspaces.filter(w => Number.isSafeInteger(Number(w.id)) && Number(w.id) > 0);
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
    label.hidden = false;
    await fetchList();
  }

  // Initialization for saved replies, thread meta, and service meter
  threadMetaMap = loadThreadMeta();
  savedReplies = loadSavedReplies();
  serviceMeter = loadServiceMeter();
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
    const contactName = typeof askPrompt === "function"
      ? await askPrompt("Customer name or number", "New WhatsApp lead")
      : "New WhatsApp lead";
    if (!contactName || !contactName.trim()) return;
    const msg = typeof askPrompt === "function"
      ? await askPrompt("Incoming customer message", "Hi, can you share details about your services?")
      : "Hi, can you share details about your services?";
    if (!msg || !msg.trim()) return;
    const id = "local-" + Date.now().toString(36);
    const now = new Date().toISOString();
    const nextRow = {
      id,
      displayName: contactName.trim(),
      assignee: "",
      humanTakeover: false,
      resolved: false,
      unreadCount: 1,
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
    rows.unshift(nextRow);
    saveLocalThreads(rows);
    triageFilter = "all";
    renderConversationList();
    void showThread(nextRow, true);
    notify("Test conversation added");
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
      const data = await beFetch(route() + "/" + encodeURIComponent(request.thread) + "/assign", {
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
      if (row) { row.humanTakeover = nextPaused; saveLocalThreads(rows); }
      activeMeta.humanTakeover = nextPaused;
      paintThreadBar();
      renderConversationList();
      notify(nextPaused ? "Takeover marked in this demo. No live automation changed." : "Takeover cleared in this demo. No live automation changed.");
      return;
    }
    const ctx = auth(), threadId = selected;
    takeoverBtn.disabled = true;
    try {
      const data = await beFetch(route() + "/" + encodeURIComponent(threadId) + "/takeover", {
        method: "POST", body: JSON.stringify({ paused: nextPaused })
      });
      if (!authorized(ctx) || selected !== threadId) return;
      activeMeta.humanTakeover = Boolean(data.humanTakeover);
      const row = rows.find(r => r.id === selected);
      if (row) row.humanTakeover = row.botMuted = activeMeta.humanTakeover;
      paintThreadBar();
      renderConversationList();
      notify(activeMeta.humanTakeover ? "You took over — bot replies are paused" : "Automation resumed");
    } catch (e) {
      if (authorized(ctx) && selected === threadId) notify(e?.message || "Couldn't update takeover status");
    } finally {
      takeoverBtn.disabled = false;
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

  // Internal team whisper notes events (never sent externally)
  function addWhisperNote() {
    if (!selected) return;
    const text = whisperInput.value.trim();
    if (!text) {
      whisperInput.focus();
      notify("Write a note first");
      return;
    }
    if (text.length > 1000) {
      whisperInput.focus();
      notify("Keep internal notes to 1,000 characters or fewer");
      return;
    }
    const row = rows.find(r => r.id === selected);
    if (!row) return;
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
    notify("Note saved — not sent to the customer");
  }
  whisperAddBtn.addEventListener("click", addWhisperNote);
  whisperInput.addEventListener("keydown", e => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      addWhisperNote();
    }
  });
  thread.addEventListener("click", e => {
    const delBtn = e.target instanceof Element ? e.target.closest("[data-whisper-del]") : null;
    if (!delBtn || !selected) return;
    const noteId = delBtn.dataset.whisperDel;
    const row = rows.find(r => r.id === selected);
    if (!row) return;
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
    paintBillingGuard();
    srTitle.value = "";
    srTpl.value = "";
    srBody.value = "";
    setSavedReplyFormOpen(false);
    notify("Saved reply added");
  });
  srRestoreBtn.addEventListener("click", () => {
    persistSavedReplies(DEFAULT_SAVED_REPLIES.map(item => ({ ...item })));
    renderSavedReplies();
    paintBillingGuard();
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
      replyText.value = (!cur || matchesExistingSnippet) ? item.body : (replyText.value + "\n" + item.body);
      const row = rows.find(r => r.id === selected);
      const csw = computeCsw(row);
      if (csw.state === "closed" && item.templateName) {
        tplSel.value = item.templateName;
      }
      paintBillingGuard();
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
        tplSel.value = "";
      }
      renderSavedReplies();
      paintBillingGuard();
      notify("Saved reply removed");
    }
  });

  tplSel.addEventListener("change", () => {
    const found = savedReplies.find(t => t.templateName && t.templateName === tplSel.value);
    if (found && found.body) replyText.value = found.body;
    paintBillingGuard();
  });

  async function submitReply(asDraft) {
    if (!selected) return;
    const body = replyText.value.trim();
    if (!body) { replyText.focus(); notify("Write a reply first"); return; }
    const mode = tplSel.value ? "template" : "text";
    const row = rows.find(r => r.id === selected);
    const csw = computeCsw(row);
    const meterCount = activeServiceCount();

    if (!localMode && asDraft) {
      saveServerDraft(selected, body);
      notify("Draft saved for this session — not sent");
      return;
    }

    // Billable template / outside-24h / over-allowance guard
    const needsBillableGuard = !asDraft && (mode === "template" || csw.state === "closed" || meterCount >= MONTHLY_FREE_SERVICE_LIMIT);
    if (needsBillableGuard) {
      paintBillingGuard();
      if (!localMode && typeof askConfirm === "function") {
        let promptMsg = "";
        if (mode === "template") {
          promptMsg = "Meta bills per delivered message for template \"" + tplSel.value + "\", and live sends need owner approval. Send this through your connected companion?";
        } else if (csw.state === "closed") {
          promptMsg = "The 24-hour reply window looks closed. Meta blocks regular replies after 24 hours unless you use an approved billable template. Try sending anyway?";
        } else {
          promptMsg = "You've reached 1,000 free service messages this month. Extra replies may bill at Meta's utility rate and need owner approval. Send this reply?";
        }
        const ok = await askConfirm(promptMsg, { safeDefault: true });
        if (!ok) return;
      }
    }

    if (localMode) {
      if (!row) return;
      if (asDraft) {
        row.draft = { body, templateName: tplSel.value };
        saveLocalThreads(rows);
        notify("Draft saved to this conversation — not sent");
        return;
      }
      delete row.draft;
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
      row.messages = [...(row.messages || []), entry];
      row.lastMessageAt = now;
      row.unreadCount = 0;
      row.humanTakeover = true;
      activeMeta.humanTakeover = true;
      if (mode === "text") {
        recordServiceMessage(entryId, true, now);
        renderServiceMeter();
      }
      saveLocalThreads(rows);
      renderMessages(row.messages, selected);
      paintThreadBar();
      renderConversationList();
      replyText.value = "";
      if (isTemplatePreview) {
        notify("Template preview saved locally — nothing was sent. Live template sends are billed by Meta and need owner approval.");
      } else if (csw.state === "closed") {
        notify("Preview saved locally — nothing was sent. Outside 24 hours, live sends need an approved billable Meta template.");
      } else {
        notify("Preview saved locally — connect the WhatsApp companion to send live replies");
      }
      return;
    }

    try {
      const receipt = await beFetch(route() + "/" + encodeURIComponent(selected) + "/reply", {
        method: "POST", body: JSON.stringify({ body, mode, templateName: tplSel.value })
      });
      if (mode === "text" && !receipt.dryRun && ["accepted","delivered","read"].includes(receipt.status)) {
        recordServiceMessage(receipt.id, false, receipt.timestamp);
        renderServiceMeter();
      }
      saveServerDraft(selected, "");
      replyText.value = "";
      if (row) await showThread(row, false);
      notify(receipt.dryRun ? "Test reply recorded. No WhatsApp message was sent." : (receipts[receipt.status] || "Reply outcome unconfirmed"));
    } catch (e) {
      notify(e?.message || "Couldn't send that reply");
    }
  }

  replyForm.addEventListener("submit", e => { e.preventDefault(); void submitReply(false); });
  replyText.addEventListener("keydown", e => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); void submitReply(false); }
  });
  replyDraftBtn.addEventListener("click", () => void submitReply(true));

  logContactBtn.addEventListener("click", () => {
    const row = rows.find(r => r.id === selected);
    if (!row || !window.OmniContacts) { notify("Contacts isn't ready yet — try again in a moment"); return; }
    window.OmniContacts.upsert({
      name: name(row),
      phone: row.phone || "",
      channel: "WhatsApp Business",
      source: "WhatsApp Inbox",
      stage: "lead",
      note: "Linked from WhatsApp (" + (row.assignee ? "assigned to " + row.assignee : "unassigned") + ")"
    });
    notify("Saved to Contacts");
  });

  refresh.addEventListener("click", () => picker.value ? fetchList(selected) : enter());
  picker.addEventListener("change", () => fetchList());
  window.OmniWhatsAppInbox = { enter, leave };
  if (page.classList.contains("active")) void enter();
})();
