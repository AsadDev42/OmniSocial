/* Connected Meta Inbox reader. Manual records remain entirely separate. */
(() => {
  "use strict";

  const screen = document.getElementById("s-inbox");
  const anchor = screen?.querySelector(".pagehead");
  const hooks = window.OmniAppHooks;
  if (!anchor || !hooks?.beFetch) return;

  const create = (tag, text, className) => {
    const item = document.createElement(tag);
    if (text) item.textContent = text;
    if (className) item.className = className;
    return item;
  };
  const button = label => {
    const item = create("button", label, "ghost");
    item.type = "button";
    return item;
  };
  const panel = create("details", "", "panel meta-inbox-reader");
  const summary = create("summary", "Connected messages");
  const help = create("p", "Read messages from eligible Facebook Pages and professional Instagram accounts. This view does not send replies.", "hintline");
  const load = button("Check workspace connections");
  const status = create("p", "", "hintline");
  status.setAttribute("role", "status");
  const body = create("div", "", "meta-inbox-body");
  const accountField = create("div");
  const accountLabel = create("label", "Connected receiving account", "flabel");
  const accountSelect = create("select");
  accountSelect.id = "meta-inbox-receiving-account";
  accountLabel.htmlFor = accountSelect.id;
  accountField.append(accountLabel, accountSelect);
  const reasons = create("ul", "", "hintline");
  const setup = create("a", "Open Connections", "plain");
  setup.href = "#connect";
  setup.hidden = true;
  const convGroup = create("section");
  const convHeading = create("h3", "Conversations");
  const refresh = button("Refresh conversations");
  const conversations = create("ul", "", "wa-inbox-list");
  const olderConversations = button("Load more conversations");
  convGroup.append(convHeading, refresh, conversations, olderConversations);
  const thread = create("section");
  const threadHeading = create("h3");
  threadHeading.tabIndex = -1;
  const threadStatus = create("p", "", "hintline");
  threadStatus.setAttribute("role", "status");
  const messages = create("ol", "", "wa-inbox-thread");
  const olderMessages = button("Load older messages");
  thread.append(threadHeading, threadStatus, messages, olderMessages);
  body.append(accountField, reasons, setup, convGroup, thread);
  panel.append(summary, help, load, status, body);
  anchor.after(panel);

  const context = () => {
    const auth = hooks.getBackend();
    const workspace = hooks.getWorkspaceId();
    return auth?.token && Number.isSafeInteger(workspace) && workspace > 0
      ? { workspace, token: auth.token, base: auth.url, scope: `/api/workspaces/${workspace}/meta-inbox` }
      : null;
  };
  const isActive = () => screen.classList.contains("active") && panel.open;
  const same = (a, b) => Boolean(a && b && a.workspace === b.workspace && a.token === b.token && a.base === b.base);
  const plain = (text, max = 180) => typeof text === "string" ? text.slice(0, max) : "";
  const cursor = value => typeof value === "string" && /^[A-Za-z0-9_.=-]{1,2100}$/.test(value) ? value : "";
  const id = n => Number.isSafeInteger(n) && n > 0;
  let current = null, account = null, accountMode = null, selected = null, epoch = 0, threadEpoch = 0;
  let accountsById = new Map();
  const knownMessageMode = row => row?.platform === "Facebook Page" ? "facebook" :
    row?.platform === "Instagram" && row?.mode === "instagram_login" ? "instagram_login" : "";
  let convNext = "", messageNext = "", convRows = new Map(), messageRows = new Map();

  function clearScope(copy = "") {
    epoch++; threadEpoch++;
    current = account = accountMode = selected = null;
    accountsById = new Map();
    convNext = messageNext = "";
    convRows = new Map(); messageRows = new Map();
    for (const target of [accountSelect, reasons, conversations, messages]) target.replaceChildren();
    for (const target of [body, setup, convGroup, thread, olderConversations, olderMessages]) target.hidden = true;
    status.textContent = copy; threadStatus.textContent = "";
    panel.removeAttribute("aria-busy"); load.disabled = refresh.disabled = false;
  }
  function resultCurrent(version, ctx, lane = "list") {
    if (version !== (lane === "thread" ? threadEpoch : epoch) || !isActive()) return false;
    if (!same(ctx, context())) {
      clearScope("Workspace or session changed. Check connections again.");
      return false;
    }
    return true;
  }
  function errorCopy(error, generic, mode = null) {
    if (error?.status === 401) return "Sign in again to view connected messages.";
    if (error?.status === 403) return "You don’t have access to read messages in this workspace.";
    if (error?.code === "META_SETUP_REQUIRED") return mode === "instagram_login"
      ? "Reconnect with Instagram Login and grant access to read messages."
      : "Reconnect this Page with a Page token and Messenger permissions before reading.";
    if (error?.code === "META_CONNECTION_CHANGED") return mode === "instagram_login"
      ? "This Instagram connection changed. Check workspace connections again."
      : "This Page connection changed. Check workspace connections again.";
    if (error?.code === "META_REFERENCE_STALE") return "Refresh conversations and open the thread again.";
    if (error?.status === 404) return "This connection or conversation is unavailable. Check workspace connections again.";
    if (error?.status === 429) return "The message provider is limiting requests. Try again later.";
    return generic;
  }
  const checkContext = () => {
    if (!screen.classList.contains("active")) {
      panel.open = false;
      clearScope();
    } else if (current && !same(current, context())) clearScope("Workspace or session changed. Check connections again.");
  };
  new MutationObserver(checkContext).observe(screen, { attributes: true, attributeFilter: ["class"] });
  window.addEventListener("omni:inbox-context-change", checkContext);
  window.addEventListener("storage", event => {
    if (event.key === null || ["sm-backend", "sm-workspace-id"].includes(event.key)) {
      panel.open = false;
      clearScope();
    }
  });
  panel.addEventListener("toggle", () => {
    if (!panel.open) clearScope();
    else if (!context()) status.textContent = "Sign in and select a workspace to read connected messages.";
  });
  clearScope();

  async function readAccounts() {
    clearScope();
    const ctx = context();
    if (!isActive() || !ctx) {
      status.textContent = "Sign in and select a workspace to read connected messages.";
      return;
    }
    current = ctx;
    const version = epoch;
    load.disabled = true;
    panel.setAttribute("aria-busy", "true");
    status.textContent = "Checking workspace connections…";
    try {
      const data = await hooks.beFetch(ctx.scope + "/accounts", { quietRead: true, cache: "no-store" });
      if (!resultCurrent(version, ctx)) return;
      if (data?.workspace_id !== ctx.workspace || !Array.isArray(data.accounts)) throw Error("Invalid workspace result");
      const allowed = data.accounts.filter(a => id(a?.connection_id) && a.state === "ready" && knownMessageMode(a));
      accountsById = new Map(allowed.map(row=>[row.connection_id,row]));
      accountSelect.replaceChildren(new Option("Choose an account", ""));
      for (const row of allowed) {
        const label = plain(row.label) || row.platform;
        accountSelect.append(new Option(label + (label===row.platform ? "" : " · "+row.platform), String(row.connection_id)));
      }
      reasons.replaceChildren(...data.accounts.filter(a=>a?.state!=="ready" && typeof a?.reason === "string").slice(0,50)
        .map(row=>create("li", `${plain(row.label) || plain(row.platform) || "Connection"}: ${plain(row.reason, 280)}`)));
      body.hidden = false;
      accountField.hidden = !allowed.length;
      setup.hidden = allowed.length > 0 && !reasons.childElementCount;
      status.textContent = allowed.length
        ? "Choose the receiving account to load conversations."
        : "No connection is ready for this reader. Check permissions in Accounts; WhatsApp and Manual inbox stay separate.";
    } catch (e) {
      if (resultCurrent(version, ctx)) status.textContent = e?.status === 404
        ? "This server does not have the connected message reader yet. The Manual inbox still works separately."
        : errorCopy(e, "Couldn’t check workspace connections. Try again.");
    } finally {
      if (resultCurrent(version, ctx)) { load.disabled = false; panel.removeAttribute("aria-busy"); }
    }
  }
  function showConversations() {
    conversations.replaceChildren(...[...convRows.values()].map(row => {
      const item = create("li");
      const open = button(row.label || "Conversation");
      if (row.updated && Number.isFinite(Date.parse(row.updated))) {
        const time = create("time", new Date(row.updated).toLocaleString(), "meta-text");
        time.dateTime = row.updated;
        open.append(time);
      }
      if (selected?.id === row.id) open.setAttribute("aria-current", "true");
      open.addEventListener("click", () => void openThread(row));
      item.append(open);
      return item;
    }));
    olderConversations.hidden = !convNext;
  }
  async function readConversations(append = false) {
    const ctx = current, connection = account, mode = accountMode;
    if (!ctx || !id(connection) || !same(ctx, context()) || !isActive()) return;
    const version = ++epoch;
    const pageCursor = append ? convNext : "";
    if (!append) {
      threadEpoch++;
      convNext = "";
      convRows = new Map();
      selected = null;
      thread.hidden = true; messages.replaceChildren(); messageRows.clear();
      showConversations();
    }
    convGroup.hidden = false;
    refresh.disabled = olderConversations.disabled = true;
    status.textContent = "Loading conversations…";
    try {
      const data = await hooks.beFetch(ctx.scope + `/accounts/${connection}/conversations` +
        (pageCursor ? "?cursor=" + encodeURIComponent(pageCursor) : ""), { quietRead: true, cache:"no-store" });
      if (!resultCurrent(version, ctx) || account !== connection) return;
      if (data?.workspace_id !== ctx.workspace || data.connection_id !== connection || knownMessageMode(data) !== mode || !Array.isArray(data.conversations))
        throw Error("Invalid conversation result");
      for (const row of data.conversations) {
        const ref = cursor(row?.thread_ref);
        const key = typeof row?.id === "string" && /^[A-Za-z0-9_-][A-Za-z0-9._=-]{0,239}$/.test(row.id) ? row.id : "";
        if (key && ref) convRows.set(key, { id: key, ref, label: plain(row.label), updated: plain(row.updated_at, 35) });
      }
      convNext = cursor(data.next_cursor);
      showConversations();
      status.textContent = convRows.size ? "Open a conversation to read its messages." : "No conversations returned for this account.";
    } catch (e) {
      if (resultCurrent(version, ctx)) status.textContent = errorCopy(e, "Couldn’t load conversations. Your manual records were not changed.", mode);
    } finally {
      if (resultCurrent(version, ctx)) refresh.disabled = olderConversations.disabled = false;
    }
  }
  function renderMessages() {
    const newest = [...messageRows.values()].sort((a, b)=>String(a.created_at).localeCompare(String(b.created_at)));
    messages.replaceChildren(...newest.map(row => {
      const outgoing = row.direction === "outgoing";
      const item = create("li", "", outgoing ? "wa-msg-out" : "wa-msg-in");
      const sender = plain(row.sender_label);
      item.append(create("p", sender || (outgoing ? "Page" : row.direction === "incoming" ? "Sender" : "Unknown sender"), "meta-text"));
      item.append(create("p", plain(row.text, 5000) || "No text available for this message."));
      if (typeof row.created_at === "string" && Number.isFinite(Date.parse(row.created_at))) {
        const time = create("time", new Date(row.created_at).toLocaleString(), "meta-text");
        time.dateTime = row.created_at;
        item.append(time);
      }
      return item;
    }));
    olderMessages.hidden = !messageNext;
  }
  async function readThread(append = false) {
    const ctx = current, connection = account, mode = accountMode, row = selected;
    if (!ctx || !row || !id(connection) || !same(ctx, context()) || !isActive()) return;
    const version = ++threadEpoch;
    const pageCursor = append ? messageNext : "";
    olderMessages.disabled = true;
    threadStatus.textContent = "Loading messages…";
    try {
      const data = await hooks.beFetch(ctx.scope + `/accounts/${connection}/conversations/${encodeURIComponent(row.ref)}/messages` +
        (pageCursor ? "?cursor=" + encodeURIComponent(pageCursor) : ""), { quietRead: true, cache:"no-store" });
      if (!resultCurrent(version, ctx, "thread") || selected !== row || account !== connection) return;
      if (data?.workspace_id !== ctx.workspace || data.connection_id !== connection ||
          data.conversation_id !== row.id || knownMessageMode(data) !== mode || !Array.isArray(data.messages)) throw Error("Invalid message result");
      for (const message of data.messages) if (typeof message?.id === "string" && message.id) messageRows.set(message.id, message);
      messageNext = mode === "instagram_login" ? "" : cursor(data.next_cursor);
      renderMessages();
      threadStatus.textContent = messageRows.size
        ? (mode === "instagram_login"
          ? "Read-only. Instagram only returns details for the most recent 20 messages."
          : "Read-only. Reply in the original account.")
        : "No messages returned in this conversation.";
    } catch (e) {
      if (resultCurrent(version, ctx, "thread")) threadStatus.textContent = errorCopy(e, "Couldn’t load messages. Reopen this conversation to retry.", mode);
    } finally {
      if (resultCurrent(version, ctx, "thread")) olderMessages.disabled = false;
    }
  }
  function openThread(row) {
    if (convRows.get(row.id) !== row) return;
    selected = row;
    messageRows = new Map(); messageNext = "";
    threadHeading.textContent = row.label || "Conversation";
    thread.hidden = false;
    showConversations();
    renderMessages();
    threadHeading.focus({ preventScroll: true });
    return readThread();
  }
  load.addEventListener("click", () => void readAccounts());
  accountSelect.addEventListener("change", () => {
    account = Number(accountSelect.value);
    accountMode = knownMessageMode(accountsById.get(account));
    if (!accountMode) {
      epoch++; threadEpoch++; selected = null; convRows.clear(); messageRows.clear();
      convGroup.hidden = thread.hidden = true;
      conversations.replaceChildren(); messages.replaceChildren();
      status.textContent = "Choose the receiving account to load conversations.";
      return;
    }
    void readConversations();
  });
  refresh.addEventListener("click", () => void readConversations());
  olderConversations.addEventListener("click", () => { if (convNext) void readConversations(true); });
  olderMessages.addEventListener("click", () => { if (messageNext) void readThread(true); });
})();
