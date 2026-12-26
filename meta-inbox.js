/* Connected Meta Inbox reader. Connected conversations also show in the main list, in memory only. */
(() => {
  "use strict";

  const screen = document.getElementById("s-inbox");
  const anchor = screen?.querySelector(".pagehead");
  const commentsPage = document.getElementById("s-comments");
  const commentsSources = document.getElementById("comments-sources");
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
  const commentSetup = create("a", "Connect a comment source", "plain");
  commentSetup.href = "#connect";
  if (commentsSources) commentsSources.prepend(commentSetup);
  else commentsPage?.querySelector(".pagehead")?.after(commentSetup);
  const panel = create("details", "", "panel meta-inbox-reader");
  const summary = create("summary", "Facebook and Instagram messages");
  const messagesHelp = "Read Facebook and Instagram messages here. Replies go out from connected Facebook Pages.";
  const help = create("p", messagesHelp, "hintline");
  const inComments = () => commentsPage?.classList.contains("active");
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
  const modeField = create("div");
  const modeLabel = create("label", "Inbox view", "flabel");
  const modeSelect = create("select");
  modeSelect.id = "meta-inbox-view";
  modeLabel.htmlFor = modeSelect.id;
  modeField.append(modeLabel, modeSelect);
  modeField.hidden = true;
  const commentView = create("section");
  const commentHead = create("h3", "Instagram comments");
  const commentHint = create("p", "Read-only. Choose a post this account owns to see its top-level comments.", "hintline");
  const commentStatus = create("p", "", "hintline");
  commentStatus.setAttribute("role", "status");
  const postList = create("ul", "", "wa-inbox-list");
  const morePosts = button("Load more posts");
  const reloadPosts = button("Refresh posts");
  const backToPosts = button("Back to posts");
  const postHead = create("h4");
  postHead.tabIndex = -1;
  const commentsList = create("ol", "", "wa-inbox-thread");
  commentsList.id = "ig-public-comments";
  const moreComments = button("Load more comments");
  commentView.append(commentHead, commentHint, commentStatus, reloadPosts, postList, morePosts,
    backToPosts, postHead, commentsList, moreComments);
  const reasons = create("ul", "", "hintline");
  const setup = create("a", "Connect or review accounts", "plain");
  setup.href = "#connect";
  setup.hidden = true;
  const convGroup = create("section");
  const convHeading = create("h3", "Conversations");
  const convoFilter = create("input");
  convoFilter.id = "meta-inbox-conversation-search";
  convoFilter.type = "search";
  convoFilter.autocomplete = "off";
  convoFilter.placeholder = "Find a conversation";
  const filterLabel = create("label", "Search loaded conversations", "flabel");
  filterLabel.htmlFor = convoFilter.id;
  const filterState = create("p", "", "hintline");
  filterState.setAttribute("role", "status");
  filterState.hidden = true;
  const refresh = button("Refresh conversations");
  const conversations = create("ul", "", "wa-inbox-list");
  const olderConversations = button("Load more conversations");
  convGroup.append(convHeading, filterLabel, convoFilter, filterState, refresh, conversations, olderConversations);
  const thread = create("section");
  const threadHeading = create("h3");
  threadHeading.tabIndex = -1;
  const threadStatus = create("p", "", "hintline");
  threadStatus.setAttribute("role", "status");
  const messages = create("ol", "", "wa-inbox-thread");
  const olderMessages = button("Load older messages");
  const replyForm = create("form", "", "wa-reply-box");
  const replyLabel = create("label", "Reply on Facebook", "flabel");
  const replyText = create("textarea");
  replyText.id = "meta-inbox-reply-text";
  replyLabel.htmlFor = replyText.id;
  replyText.rows = 3;
  replyText.maxLength = 4000; // UTF-16 DOM ceiling; the provider cap is checked below by character.
  replyText.setAttribute("aria-describedby", "meta-inbox-reply-status");
  const replyStatus = create("p", "", "hintline");
  replyStatus.id = "meta-inbox-reply-status";
  replyStatus.setAttribute("role", "status");
  const send = create("button", "Send reply", "btn");
  send.type = "submit";
  const snippets = create("details"), choices = create("select");
  choices.setAttribute("aria-label","Saved reply for this account");
  const save = button("Save current reply"), insert = button("Insert reply"), forget = button("Forget reply");
  snippets.append(create("summary","Saved replies"),create("p",
    "For this account while the reader stays open. Remove personal details before saving. Inserting only edits the draft.","hintline"),
    choices,save,insert,forget);
  replyForm.append(replyLabel, replyText, snippets, replyStatus, send);
  thread.append(threadHeading, threadStatus, messages, olderMessages, replyForm);
  body.append(accountField, modeField, reasons, setup, convGroup, thread, commentView);
  panel.append(summary, help, load, status, body);
  const whatsapp = anchor.querySelector('.in-links a[href="#whatsapp"]');
  let inboxSources;
  const desk = screen.querySelector("#in-desk");
  if (whatsapp && desk) {
    // Group optional sources without wiring their separate requests together.
    const sources = create("div", "", "in-sources");
    inboxSources = sources;
    sources.id = "in-sources";
    const toggle = button("Connected DMs");
    toggle.className = "plain";
    toggle.id = "in-sources-toggle";
    toggle.setAttribute("aria-controls", sources.id);
    whatsapp.before(toggle);
    const waPanel = create("details", "", "panel");
    waPanel.id = "in-whatsapp-source";
    waPanel.append(create("summary", "WhatsApp messages"), whatsapp);
    waPanel.addEventListener("toggle", () => {
      if (waPanel.open && !sources.hidden && screen.classList.contains("active") && !screen.dataset.inboxView) {
        window.OmniWhatsAppInbox?.showInInbox(waPanel);
      } else {
        window.OmniWhatsAppInbox?.closeInInbox(waPanel);
      }
    });
    sources.append(panel, waPanel);
    anchor.after(sources);
    const showSources = open => {
      sources.hidden = !open;
      if (!open) {
        waPanel.open = false;
        window.OmniWhatsAppInbox?.closeInInbox(waPanel);
      }
      toggle.setAttribute("aria-expanded", String(open));
      // Do not close the Meta reader here: its own close action discards
      // in-memory reply drafts. Hiding the source group is only a layout change.
    };
    const heading = anchor.querySelector("#manual-inbox-title");
    const intro = anchor.querySelector(".sub");
    if (intro) intro.textContent = "Read direct messages from connected accounts, or save a manual record without sending anything.";
    const logHeading = create("h2", "Manual log", "sectitle in-manual-heading");
    desk.before(logHeading);
    let sourcesWereEligible = false;
    const reconcileSources = () => {
      if (heading && screen.classList.contains("active") && screen.dataset.inboxView !== "capture") heading.textContent = "Inbox";
      toggle.hidden = logHeading.hidden = Boolean(screen.dataset.inboxView);
      const eligible = !toggle.hidden && screen.classList.contains("active");
      if (!eligible) showSources(false);
      else if (!sourcesWereEligible) showSources(true);
      sourcesWereEligible = eligible;
    };
    showSources(false);
    toggle.addEventListener("click", () => showSources(sources.hidden));
    new MutationObserver(reconcileSources).observe(screen, {
      attributes: true, attributeFilter: ["class", "data-inbox-view"]
    });
    reconcileSources();
  } else {
    const dmDock = screen.querySelector("#inbox-sources");
    if (dmDock) {
      inboxSources = dmDock;
      dmDock.prepend(panel);
    } else anchor.after(panel);
  }

  const context = () => {
    const auth = hooks.getBackend();
    const workspace = hooks.getWorkspaceId();
    return auth?.token && Number.isSafeInteger(workspace) && workspace > 0
      ? { workspace, token: auth.token, base: auth.url, scope: `/api/workspaces/${workspace}/meta-inbox` }
      : null;
  };
  const isActive = () => (screen.classList.contains("active") || inComments()) && panel.open;
  const same = (a, b) => Boolean(a && b && a.workspace === b.workspace && a.token === b.token && a.base === b.base);
  const plain = (text, max = 180) => typeof text === "string" ? text.slice(0, max) : "";
  const cursor = value => typeof value === "string" && /^[A-Za-z0-9_.=-]{1,2100}$/.test(value) ? value : "";
  const id = n => Number.isSafeInteger(n) && n > 0;
  let current = null, account = null, accountMode = null, selected = null, epoch = 0, threadEpoch = 0;
  let accountsById = new Map();
  let replyDrafts = new Map(); // In-memory only; do not persist conversation text to browser storage.
  const savedByAccount = new Map();
  function paintSaved() {
    const saved = savedByAccount.get(account) || [];
    choices.replaceChildren(...saved.map((text,index)=>new Option(text.slice(0,70),String(index))));
    choices.hidden = insert.hidden = forget.hidden = !saved.length;
    save.disabled = insert.disabled = replyText.readOnly;
  }
  save.addEventListener("click",()=>{
    const saved = savedByAccount.get(account) || [];
    const value = replyText.value.trim();
    if (!activeDraft()?.enabled || replyText.readOnly || !same(current,context())) return;
    if (!value || [...value].length>2000) {
      replyStatus.textContent = "Enter a reply of up to 2,000 characters first.";
      return;
    }
    if (!saved.includes(value) && saved.length>=15) {
      replyStatus.textContent = "Forget a saved reply before adding another.";
      return;
    }
    if (!saved.includes(value)) saved.push(value);
    savedByAccount.set(account,saved);
    paintSaved();
    choices.selectedIndex = saved.indexOf(value);
    replyStatus.textContent = "Reply saved for this session.";
  });
  insert.addEventListener("click",()=>{
    const value = savedByAccount.get(account)?.[choices.selectedIndex];
    if (!value || !activeDraft()?.enabled || replyText.readOnly || !same(current,context())) return;
    const next = [replyText.value,value].filter(Boolean).join("\n");
    if ([...next].length>2000) {
      replyStatus.textContent = "Shorten the draft before inserting this reply.";
      return;
    }
    replyText.value = next;
    replyText.dispatchEvent(new Event("input",{bubbles:true}));
    replyText.focus();
  });
  forget.addEventListener("click",()=>{
    if (choices.selectedIndex<0) return;
    savedByAccount.get(account)?.splice(choices.selectedIndex,1);
    paintSaved();
    replyStatus.textContent = "Saved reply removed. Your draft is unchanged.";
  });
  const draftKey = () => selected ? JSON.stringify([account, selected.id]) : "";
  const activeDraft = () => replyDrafts.get(draftKey());
  const windowCopy = "Facebook only accepts replies within 24 hours of a verified incoming message.";
  function paintReply() {
    const draft = activeDraft();
    replyForm.hidden = !draft?.enabled;
    replyText.value = draft?.text || "";
    replyText.readOnly = Boolean(draft?.pending || draft?.held);
    paintSaved();
    replyStatus.textContent = draft?.copy || windowCopy;
    send.disabled = !draft?.enabled || draft.pending || draft.held || !draft.text.trim() || [...draft.text].length > 2000;
  }
  function enableReply(enabled) {
    const key = draftKey();
    if (key && enabled && !replyDrafts.has(key)) {
      if (replyDrafts.size >= 20) {
        // Do not evict a pending or uncertain draft, nor silently discard typed text.
        const empty = [...replyDrafts].find(([, item]) => !item.text && !item.pending && !item.held);
        if (empty) replyDrafts.delete(empty[0]);
        else {
          threadStatus.textContent = "Finish or copy an existing reply draft before opening another.";
          paintReply();
          return;
        }
      }
      replyDrafts.set(key, { enabled: true, text: "", requestId: "", copy: "" });
    }
    const draft = activeDraft();
    if (draft) draft.enabled = Boolean(enabled);
    paintReply();
  }
  const linkedInstagramMode = "instagram_facebook_login";
  const knownMessageMode = row => row?.platform === "Facebook Page" ? "facebook" :
    row?.platform === "Instagram" && ["instagram_login",linkedInstagramMode].includes(row?.mode) ? row.mode : "";
  let convNext = "", messageNext = "", convRows = new Map(), messageRows = new Map();
  let activeMode = "", commentsEpoch = 0, mediaCursor = "", commentCursor = "", chosenPost = null;
  let mediaRows = new Map(), commentRows = new Map();
  const ownedComments = row => row?.platform === "Instagram" && row?.mode === "instagram_login"
    ? row.owned_media_comments : null;
  const readyForComments = row => ownedComments(row)?.state === "available";
  function clearComments() {
    commentsEpoch++;
    mediaCursor = commentCursor = "";
    chosenPost = null;
    mediaRows.clear(); commentRows.clear();
    for (const target of [postList, commentsList]) target.replaceChildren();
    for (const target of [commentView, backToPosts, postHead, commentsList, morePosts, moreComments]) target.hidden = true;
    postList.hidden = reloadPosts.hidden = false;
    morePosts.disabled = reloadPosts.disabled = moreComments.disabled = false;
    commentStatus.textContent = "";
  }

  const unavailableHint = () => {
    const topic = inComments() ? "Instagram comments" : "connected messages";
    return hooks.getBackend()?.token ? `Choose a workspace to read ${topic}.` : `Sign in to read ${topic}. Messages you log yourself need no connection.`;
  };
  function revealSetup(label) {
    setup.textContent = label;
    setup.href = label === "Open Settings" ? "#settings" : "#connect";
    setup.hidden = false;
    body.hidden = false;
  }
  function clearScope(copy = "", keepDrafts = false) {
    epoch++; threadEpoch++;
    current = account = accountMode = selected = null;
    activeMode = ""; modeField.hidden = true; clearComments();
    accountsById = new Map();
    if (!keepDrafts) { replyDrafts = new Map(); savedByAccount.clear(); snippets.open=false; }
    paintReply();
    convNext = messageNext = "";
    convRows = new Map(); messageRows = new Map();
    convoFilter.value = ""; filterState.textContent = ""; filterState.hidden = true;
    for (const target of [accountSelect, reasons, conversations, messages]) target.replaceChildren();
    for (const target of [body, setup, convGroup, thread, olderConversations, olderMessages]) target.hidden = true;
    status.textContent = copy; threadStatus.textContent = "";
    commentSetup.textContent = "Connect a comment source";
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
      : mode === linkedInstagramMode ? "Reconnect through Facebook Login and enable Instagram Inbox access for the linked Page."
      : "Reconnect this Page with a Page token and Messenger permissions before reading.";
    if (error?.code === "META_CONNECTION_CHANGED") return ["instagram_login",linkedInstagramMode].includes(mode)
      ? "This Instagram connection changed. Check workspace connections again."
      : "This Page connection changed. Check workspace connections again.";
    if (error?.code === "META_REFERENCE_STALE") return "Refresh conversations and open the thread again.";
    if (error?.status === 404) return "This connection or conversation is unavailable. Check workspace connections again.";
    if (error?.status === 429) return "The message provider is limiting requests. Try again later.";
    return generic;
  }
  let lane = "";
  const checkContext = () => {
    load.hidden = inComments() && !hooks.getBackend()?.token;
    const next = inComments() ? "comments" : screen.classList.contains("active") ? "messages" : "";
    if (next !== lane) {
      lane = next;
      panel.open = false;
      clearScope();
      if (lane === "comments" && commentsSources) {
        summary.textContent = "Instagram comments";
        help.textContent = "Choose an Instagram account to see the comments on its posts.";
        commentsSources.prepend(panel);
      } else if (lane === "messages" && inboxSources) {
        summary.textContent = "Facebook and Instagram messages";
        help.textContent = messagesHelp;
        inboxSources.prepend(panel);
      }
    } else if (current && !same(current, context())) clearScope("Workspace or session changed. Check connections again.");
  };
  const laneObserver = new MutationObserver(checkContext);
  laneObserver.observe(screen, { attributes: true, attributeFilter: ["class"] });
  if (commentsPage) laneObserver.observe(commentsPage, { attributes: true, attributeFilter: ["class"] });
  checkContext();
  window.addEventListener("omni:inbox-context-change", checkContext);
  window.addEventListener("storage", event => {
    if (event.key === null || ["sm-backend", "sm-workspace-id"].includes(event.key)) {
      panel.open = false;
      clearScope();
    }
  });
  panel.addEventListener("toggle", () => {
    if (!panel.open) clearScope();
    else if (!context()) {
      status.textContent = unavailableHint();
      if (!inComments()) revealSetup("Open Settings");
      for (const target of [accountField, reasons]) target.hidden = true;
    }
  });
  clearScope();

  async function readAccounts() {
    const ctx = context();
    clearScope("", same(current, ctx));
    if (!isActive() || !ctx) {
      status.textContent = unavailableHint();
      if (isActive() && !inComments()) revealSetup("Open Settings");
      for (const target of [accountField, reasons]) target.hidden = true;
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
      const allowed = data.accounts.filter(a => id(a?.connection_id) &&
        (inComments() ? readyForComments(a) : a.state === "ready" && knownMessageMode(a)));
      accountsById = new Map(allowed.map(row=>[row.connection_id,row]));
      accountSelect.replaceChildren(new Option("Choose an account", ""));
      for (const row of allowed) {
        const label = plain(row.label) || row.platform;
        const mode = knownMessageMode(row);
        const suffix = mode === linkedInstagramMode ? " · Instagram via Facebook Login" : label===row.platform ? "" : " · "+row.platform;
        accountSelect.append(new Option(label+suffix,String(row.connection_id)));
      }
      reasons.replaceChildren(...data.accounts.slice(0,50).flatMap(row => {
        const label = plain(row?.label) || plain(row?.platform) || "Connection";
        const comments = ownedComments(row);
        return [
          ...(!inComments() && row?.state !== "ready" && typeof row?.reason === "string" ? [create("li", `${label} messages: ${plain(row.reason, 280)}`)] : []),
          ...(inComments() && comments?.state === "setup_required" && typeof comments.reason === "string"
            ? [create("li", `${label} comments: ${plain(comments.reason, 280)}`)] : []),
        ];
      }));
      body.hidden = false;
      accountField.hidden = !allowed.length;
      reasons.hidden = !reasons.childElementCount;
      setup.hidden = true;
      if (!allowed.length || reasons.childElementCount) {
        if (inComments()) commentSetup.textContent = data.accounts.length ? "Review comment connections" : "Connect a comment source";
        else revealSetup(data.accounts.length ? "Review account connections" : "Connect account");
      }
      status.textContent = allowed.length
        ? inComments() ? "Choose an Instagram account to view its comments." : "Choose a receiving account to open its connected Inbox."
        : !data.accounts.length ? (inComments() ? "No Instagram comment source is connected to this workspace." : "No Facebook or Instagram message source is connected to this workspace.")
          : inComments() ? "No eligible Instagram comment source. Publishing access alone does not include comment access."
          : "None of these connections can read messages yet. Check account permissions below.";
    } catch (e) {
      if (resultCurrent(version, ctx)) status.textContent = e?.status === 404
        ? "This server does not have the connected message reader yet. Messages you log yourself still work."
        : errorCopy(e, "Couldn’t check workspace connections. Try again.");
    } finally {
      if (resultCurrent(version, ctx)) { load.disabled = false; panel.removeAttribute("aria-busy"); }
    }
  }
  function showConversations() {
    const query = convoFilter.value.trim().normalize("NFKC").toLowerCase();
    const loaded = [...convRows.values()];
    const matches = query ? loaded.filter(row => (row.label || "Conversation").normalize("NFKC").toLowerCase().includes(query)) : loaded;
    filterState.hidden = !query;
    filterState.textContent = !query ? "" : !matches.length
      ? "No loaded conversations match. Try a different search or load more conversations if available."
      : `${matches.length} of ${loaded.length} loaded conversations match.`;
    conversations.replaceChildren(...matches.map(row => {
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
      selected = null; paintReply();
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
      status.textContent = convRows.size ? "Open a conversation to read its messages." : "No conversations were returned after checking this account.";
    } catch (e) {
      if (resultCurrent(version, ctx)) {
        status.textContent = errorCopy(e, "Couldn’t load conversations. Your manual records were not changed.", mode);
        if (e?.status === 401) revealSetup("Open Settings");
        else if (e?.code === "META_CONNECTION_CHANGED" || e?.code === "META_SETUP_REQUIRED") revealSetup("Review account connections");
      }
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
      item.append(create("p", sender || (outgoing ? (accountMode==="facebook" ? "Page" : "Instagram account") : row.direction === "incoming" ? "Sender" : "Unknown sender"), "meta-text"));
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
    if (!append) enableReply(false);
    threadStatus.textContent = "Loading messages…";
    try {
      const data = await hooks.beFetch(ctx.scope + `/accounts/${connection}/conversations/${encodeURIComponent(row.ref)}/messages` +
        (pageCursor ? "?cursor=" + encodeURIComponent(pageCursor) : ""), { quietRead: true, cache:"no-store" });
      if (!resultCurrent(version, ctx, "thread") || selected !== row || account !== connection) return;
      if (data?.workspace_id !== ctx.workspace || data.connection_id !== connection ||
          data.conversation_id !== row.id || knownMessageMode(data) !== mode || !Array.isArray(data.messages)) throw Error("Invalid message result");
      for (const message of data.messages) if (typeof message?.id === "string" && message.id) messageRows.set(message.id, message);
      messageNext = mode === "facebook" ? cursor(data.next_cursor) : "";
      renderMessages();
      threadStatus.textContent = messageRows.size
        ? (mode === "instagram_login"
          ? "Read-only. Instagram only returns details for the most recent 20 messages."
          : mode === linkedInstagramMode ? "Read-only. Up to 20 message details are available here. Open Instagram for older history."
          : data.reply_available === true ? "Facebook Messenger conversation" : "Read-only. Reply in the original account.")
        : "No messages returned in this conversation.";
      enableReply(mode === "facebook" && data.reply_available === true && messageRows.size > 0);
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
  replyText.addEventListener("input", () => {
    const draft = activeDraft();
    if (!draft?.enabled || draft.pending || draft.held) return;
    draft.text = replyText.value;
    draft.requestId = "";
    draft.copy = "";
    const length = [...draft.text].length;
    replyStatus.textContent = length > 2000 ? "Shorten this reply to 2,000 characters or fewer." : windowCopy;
    send.disabled = length > 2000 || !draft.text.trim();
  });
  replyForm.addEventListener("submit", async event => {
    event.preventDefault();
    const ctx = current, row = selected, connection = account, key = draftKey(), draft = activeDraft();
    if (!ctx || !row || !isActive() || !same(ctx, context()) || accountMode !== "facebook"
        || replyForm.hidden || !draft?.enabled || draft.pending || draft.held || !draft.text.trim()
        || [...draft.text].length > 2000) return;
    if (!globalThis.crypto?.randomUUID) {
      draft.copy = "This browser cannot create a safe reply request. Copy the text and use Messenger.";
      paintReply();
      return;
    }
    draft.requestId ||= crypto.randomUUID();
    draft.pending = true;
    draft.copy = "Sending this reply to Facebook…";
    paintReply();
    try {
      const data = await hooks.beFetch(ctx.scope + `/accounts/${connection}/conversations/${encodeURIComponent(row.ref)}/reply`, {
        method: "POST", body: JSON.stringify({ text: draft.text, request_id: draft.requestId }),
      });
      if (data?.workspace_id !== ctx.workspace || data.connection_id !== connection || data.conversation_id !== row.id
          || typeof data.attempt_id !== "string" || data.delivered !== null) throw Error("Reply receipt is unverified");
      if (data.state === "accepted") {
        draft.text = "";
        draft.requestId = "";
        draft.copy = "Facebook accepted the reply. Delivery is not confirmed.";
      } else if (data.state === "rejected") {
        draft.copy = "This reply was not dispatched. Your text is still here.";
      } else {
        throw Error("Reply receipt is unverified");
      }
    } catch (error) {
      const blocked = {
        META_REPLY_WINDOW: "The 24-hour reply window is closed. Your text is still here.",
        META_REPLY_THREAD: "Facebook could not verify the recipient. Your text is still here.",
        META_REFERENCE_STALE: "Refresh conversations and reopen this chat. Your text is still here.",
        META_REPLY_INPUT: "This reply was not accepted. Review the text and try again.",
        META_SETUP_REQUIRED: "Reconnect this Page with Messenger permissions. Your text is still here.",
      };
      if (typeof error?.code === "string" && Object.hasOwn(blocked, error.code)) draft.copy = blocked[error.code];
      else {
        draft.held = true;
        draft.copy = "Send not confirmed. Check this chat in Messenger. You can still copy the text.";
      }
    } finally {
      draft.pending = false;
      if (same(ctx, context()) && replyDrafts.get(key) === draft && draftKey() === key && isActive()) paintReply();
    }
  });
  function showCommentPosts() {
    postList.replaceChildren(...[...mediaRows.values()].map(row => {
      const li = create("li");
      const open = button(row.label || "Instagram post");
      if (row.when && Number.isFinite(Date.parse(row.when))) {
        const at = create("time", new Date(row.when).toLocaleDateString(), "meta-text");
        at.dateTime = row.when;
        open.append(at);
      }
      open.dataset.postKey = row.key;
      open.addEventListener("click", () => void openComments(row));
      li.append(open);
      return li;
    }));
    postList.hidden = reloadPosts.hidden = Boolean(chosenPost);
    morePosts.hidden = Boolean(chosenPost) || !mediaCursor;
    for (const node of [backToPosts, postHead, commentsList]) node.hidden = !chosenPost;
    moreComments.hidden = !chosenPost || !commentCursor;
  }
  function commentsContext() {
    const ctx = current;
    return activeMode === "comments" && isActive() && same(ctx, context()) && readyForComments(accountsById.get(account))
      ? ctx : null;
  }
  function commentsCurrent(generation, ctx, connection) {
    return generation === commentsEpoch && account === connection && same(ctx, commentsContext());
  }
  function commentFailure(error, fallback) {
    if (error?.code === "META_REFERENCE_STALE") return "This post selection expired. Go back and refresh posts.";
    if (error?.code === "META_SETUP_REQUIRED" || error?.code === "META_COMMENTS_SETUP_REQUIRED")
      return "Reconnect with Instagram Login and grant Manage Comments.";
    return errorCopy(error, fallback, "instagram_login");
  }
  async function loadCommentPosts(append = false) {
    const ctx = commentsContext(), connection = account, next = append ? mediaCursor : "";
    if (!ctx || chosenPost || (append && !next)) return;
    const generation = ++commentsEpoch;
    if (!append) { mediaRows.clear(); mediaCursor = ""; showCommentPosts(); }
    reloadPosts.disabled = morePosts.disabled = true;
    commentStatus.textContent = "Loading owned posts…";
    try {
      const data = await hooks.beFetch(ctx.scope + `/accounts/${connection}/owned-media` +
        (next ? "?cursor=" + encodeURIComponent(next) : ""), { quietRead: true, cache: "no-store" });
      if (!commentsCurrent(generation, ctx, connection)) return;
      if (data?.workspace_id !== ctx.workspace || data.connection_id !== connection || !Array.isArray(data.media))
        throw Error("Invalid owned-post page");
      for (const row of data.media.slice(0,25)) {
        const ref = cursor(row?.media_ref), key = cursor(row?.media_key);
        if (ref && key) mediaRows.set(key, { key, ref, label: plain(row.label, 145) || plain(row.media_type, 30), when: plain(row.published_at, 35) });
      }
      mediaCursor = cursor(data.next_cursor);
      showCommentPosts();
      commentStatus.textContent = mediaRows.size ? "Choose a post to read its comments."
        : data.unverified_media ? "Instagram did not confirm ownership for the posts on this page."
        : "No owned posts returned for this account.";
    } catch (error) {
      if (commentsCurrent(generation, ctx, connection)) commentStatus.textContent = commentFailure(error, "Couldn’t load owned posts. Refresh posts to try again.");
    } finally {
      if (commentsCurrent(generation, ctx, connection)) reloadPosts.disabled = morePosts.disabled = false;
    }
  }
  async function loadCommentPage(append = false) {
    const ctx = commentsContext(), connection = account, row = chosenPost, next = append ? commentCursor : "";
    if (!ctx || !row || (append && !next)) return;
    const generation = ++commentsEpoch;
    moreComments.disabled = true;
    commentStatus.textContent = "Loading comments…";
    try {
      const data = await hooks.beFetch(ctx.scope + `/accounts/${connection}/owned-media/${encodeURIComponent(row.ref)}/comments` +
        (next ? "?cursor=" + encodeURIComponent(next) : ""), { quietRead: true, cache: "no-store" });
      if (!commentsCurrent(generation, ctx, connection) || chosenPost !== row) return;
      if (data?.workspace_id !== ctx.workspace || data.connection_id !== connection || data.media_ref !== row.ref
          || !Array.isArray(data.comments)) throw Error("Invalid comment page");
      for (const entry of data.comments.slice(0,25)) {
        const id = plain(entry?.id, 240);
        if (id) commentRows.set(id, entry);
      }
      commentCursor = cursor(data.next_cursor);
      commentsList.replaceChildren(...[...commentRows.values()].map(entry => {
        const li = create("li", "", "wa-msg-in");
        li.append(create("p", plain(entry.author_label) || "Instagram commenter", "meta-text"),
          create("p", plain(entry.text, 4000) || "No text available."));
        if (Number.isFinite(Date.parse(entry.created_at))) {
          const date = create("time", new Date(entry.created_at).toLocaleString(), "meta-text");
          date.dateTime = entry.created_at;
          li.append(date);
        }
        if (typeof window.keepCommentButton === "function" && plain(entry.text, 4000)) li.append(window.keepCommentButton({ platform: "Instagram",
          account: plain(accountsById.get(connection)?.label, 80), sender: plain(entry.author_label, 120), message: plain(entry.text, 4000), post: row.label, at: entry.created_at }));
        return li;
      }));
      moreComments.hidden = !commentCursor;
      commentStatus.textContent = commentRows.size ? "Top-level comments from this post." : "No comments returned for this post.";
    } catch (error) {
      if (commentsCurrent(generation, ctx, connection)) commentStatus.textContent = commentFailure(error, "Couldn’t load comments for this post.");
    } finally {
      if (commentsCurrent(generation, ctx, connection)) moreComments.disabled = false;
    }
  }
  function openComments(row) {
    if (!commentsContext() || mediaRows.get(row.key) !== row) return;
    chosenPost = row;
    commentRows.clear(); commentsList.replaceChildren(); commentCursor = "";
    postHead.textContent = row.label || "Instagram post";
    showCommentPosts();
    postHead.focus({ preventScroll: true });
    return loadCommentPage();
  }
  backToPosts.addEventListener("click", () => {
    const key = chosenPost?.key;
    chosenPost = null; commentsEpoch++; commentsList.replaceChildren(); commentRows.clear(); commentCursor = "";
    reloadPosts.disabled = morePosts.disabled = false;
    commentStatus.textContent = "Choose a post to read its comments.";
    showCommentPosts();
    [...postList.querySelectorAll("button")].find(node => node.dataset.postKey === key)?.focus({ preventScroll: true });
  });
  reloadPosts.addEventListener("click", () => void loadCommentPosts());
  morePosts.addEventListener("click", () => void loadCommentPosts(true));
  moreComments.addEventListener("click", () => void loadCommentPage(true));
  function setMode(mode) {
    epoch++; threadEpoch++; selected = null; paintReply(); clearComments();
    convRows.clear(); messageRows.clear(); convNext = messageNext = "";
    conversations.replaceChildren(); messages.replaceChildren();
    convGroup.hidden = thread.hidden = olderConversations.hidden = olderMessages.hidden = true;
    refresh.disabled = olderConversations.disabled = olderMessages.disabled = false;
    activeMode = mode;
    convoFilter.value = ""; filterState.textContent = ""; filterState.hidden = true;
    if (mode === "comments") {
      commentView.hidden = false;
      status.textContent = "Read comments from the selected Instagram account.";
      void loadCommentPosts();
    } else if (mode === "messages") void readConversations();
    else status.textContent = "Choose the receiving account to load conversations.";
  }
  modeSelect.addEventListener("change", () => setMode(modeSelect.value === "comments" && readyForComments(accountsById.get(account))
    ? "comments" : "messages"));
  load.addEventListener("click", () => void readAccounts());
  accountSelect.addEventListener("change", () => {
    account = Number(accountSelect.value);
    const row = accountsById.get(account);
    accountMode = knownMessageMode(row);
    const ready = !inComments() && row?.state === "ready" && accountMode;
    const hasComments = inComments() && readyForComments(row);
    modeSelect.replaceChildren(...[
      ...(ready ? [new Option("Messages", "messages")] : []),
      ...(hasComments ? [new Option("Instagram comments", "comments")] : []),
    ]);
    modeField.hidden = !(ready && hasComments);
    setMode(ready ? "messages" : hasComments ? "comments" : "");
  });
  convoFilter.addEventListener("input", showConversations);
  refresh.addEventListener("click", () => void readConversations());
  olderConversations.addEventListener("click", () => { if (convNext) void readConversations(true); });
  olderMessages.addEventListener("click", () => { if (messageNext) void readThread(true); });

  /* ---------- The same conversations in the main list of Messages ----------
     Kept in memory only: text from a connected account is never written to this browser. */
  const FRESH_MS = 300000;
  let live = [], liveCtx = null, liveAt = 0, liveRun = 0, liveSeq = 0, liveBusy = false;
  const dayOf = at => { const day = Number.isFinite(Date.parse(at)) ? new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(at)) : ""; return day; };
  const paintLive = () => { if (screen.classList.contains("active")) window.renderInbox?.(); };
  const say = text => window.toast?.(text);
  const tell = (x, text) => { if (document.getElementById("chat-reply-dm")?.dataset.chatId === String(x.id)) window.setInboxState?.("dm", text); };
  const liveSite = x => x.platform === "Instagram" ? "Instagram" : "Facebook";
  function dropLive() { liveRun++; liveBusy = false; liveCtx = null; liveAt = 0; const had = live.length; live = []; if (had) paintLive(); }
  async function loadLive(asked) {
    const ctx = context();
    if (!same(liveCtx, ctx)) dropLive();
    if (!ctx) return;
    if (liveBusy || !asked && Date.now() - liveAt < FRESH_MS) return;
    const run = ++liveRun, ok = () => run === liveRun && same(ctx, context());
    liveCtx = ctx; liveAt = Date.now(); liveBusy = true;
    let note = "", accounts = 0;
    const next = [];
    try {
      const data = await hooks.beFetch(ctx.scope + "/accounts", { quietRead: true, cache: "no-store" });
      if (!ok()) return;
      if (data?.workspace_id !== ctx.workspace || !Array.isArray(data.accounts)) throw Error("Invalid workspace result");
      for (const row of data.accounts.filter(a => id(a?.connection_id) && a.state === "ready" && knownMessageMode(a)).slice(0, 20)) {
        const conn = row.connection_id, mode = knownMessageMode(row), old = live.filter(x => x.live.conn === conn);
        accounts++;
        try {
          const got = await hooks.beFetch(ctx.scope + `/accounts/${conn}/conversations`, { quietRead: true, cache: "no-store" });
          if (!ok()) return;
          if (got?.workspace_id !== ctx.workspace || got.connection_id !== conn || knownMessageMode(got) !== mode || !Array.isArray(got.conversations)) throw Error("Invalid conversation result");
          const seen = new Set();
          for (const talk of got.conversations) {
            const ref = cursor(talk?.thread_ref), key = typeof talk?.id === "string" && /^[A-Za-z0-9_-][A-Za-z0-9._=-]{0,239}$/.test(talk.id) ? talk.id : "";
            if (!ref || !key || seen.has(key)) continue;
            seen.add(key);
            const x = old.find(y => y.live.key === key) || { id: 8e15 + ++liveSeq, kind: "dm", platform: row.platform, account: plain(row.label, 120) || row.platform, sender: plain(talk.label, 120) || "Conversation", message: "", status: "read",
              live: { conn, mode, key, can: false, next: "", state: "", msgs: new Map(), ask: null, busy: false } };
            x.live.ref = ref; x.received_at = dayOf(talk.updated_at);
            next.push(x);
          }
          next.push(...old.filter(x => !seen.has(x.live.key))); /* older ones that are already here stay */
        } catch (e) { if (!ok()) return; next.push(...old); note = errorCopy(e, "Conversations could not be loaded. Try again.", mode); }
      }
      live = next;
    } catch (e) { if (!ok()) return; note = e?.status === 404 ? "This server cannot read messages yet" : errorCopy(e, "Conversations could not be loaded. Try again."); }
    finally { if (run === liveRun) liveBusy = false; }
    paintLive();
    if (asked) say(note || (accounts ? "Messages are up to date" : "Connect Facebook or Instagram first"));
  }
  const liveMsgs = x => [...x.live.msgs.values()].sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
  async function readLive(x, older) {
    const ctx = context(), box = x.live, run = liveRun;
    if (!ctx || !same(ctx, liveCtx) || box.busy || older && !box.next) return;
    const here = () => run === liveRun && same(ctx, context()) && live.includes(x);
    box.busy = true; box.state = "Loading"; paintLive();
    try {
      const data = await hooks.beFetch(ctx.scope + `/accounts/${box.conn}/conversations/${encodeURIComponent(box.ref)}/messages` + (older ? "?cursor=" + encodeURIComponent(box.next) : ""), { quietRead: true, cache: "no-store" });
      if (!live.includes(x) || !same(ctx, context())) return;
      if (data?.workspace_id !== ctx.workspace || data.connection_id !== box.conn || data.conversation_id !== box.key || knownMessageMode(data) !== box.mode || !Array.isArray(data.messages)) throw Error("Invalid message result");
      const first = !box.msgs.size;
      for (const m of data.messages) if (typeof m?.id === "string" && m.id) {
        const text = plain(m.text, 5000);
        for (const [k, v] of box.msgs) if (v.mine && v.text === text && m.direction === "outgoing") box.msgs.delete(k); /* our own line came back from Facebook */
        box.msgs.set(m.id, { id: m.id, text, direction: m.direction, name: plain(m.sender_label, 120), created_at: plain(m.created_at, 35) });
      }
      if (older || first) box.next = box.mode === "facebook" ? cursor(data.next_cursor) : "";
      box.can = box.mode === "facebook" && data.reply_available === true && box.msgs.size > 0;
      const all = liveMsgs(x), last = all.at(-1), from = all.findLast(m => m.direction === "incoming" && m.name);
      if (from && x.sender === "Instagram conversation") x.sender = from.name;
      x.message = last ? last.text || "Photo or file" : "";
      box.state = last ? "" : "No messages in this conversation";
    } catch (e) { if (here()) box.state = errorCopy(e, "Messages could not be loaded. Open it again.", box.mode); }
    finally { box.busy = false; if (box.state === "Loading") box.state = ""; paintLive(); }
  }
  /* Sends for real. The request id stays with the same words, so a second press never sends them twice. */
  async function sendLive(x, words) {
    const ctx = context(), box = x.live, text = String(words || "").trim();
    if (!ctx || !same(ctx, liveCtx) || !live.includes(x)) return say("Open Messages again, then send");
    if (!box.can || box.sending) return;
    if ([...text].length > 2000) return tell(x, "Keep the reply within 2,000 characters");
    if (!globalThis.crypto?.randomUUID) return tell(x, "This browser cannot send it. Copy it instead.");
    if (box.ask?.text !== text) box.ask = { text, id: crypto.randomUUID() };
    const btn = () => document.querySelector(`.chat[data-chat-id="${x.id}"] .chat-send-btn`), hold = on => { const b = btn(); if (b) { b.disabled = on; b.querySelector("span").textContent = on ? "Sending" : "Send on " + liveSite(x); } };
    box.sending = true; hold(true); tell(x, "");
    let said = "";
    try {
      const data = await hooks.beFetch(ctx.scope + `/accounts/${box.conn}/conversations/${encodeURIComponent(box.ref)}/reply`, { method: "POST", body: JSON.stringify({ text, request_id: box.ask.id }) });
      if (data?.workspace_id !== ctx.workspace || data.connection_id !== box.conn || data.conversation_id !== box.key || typeof data.attempt_id !== "string" || data.delivered !== null) throw Error("Reply receipt is unverified");
      if (data.state === "rejected") said = "Not sent. Your text is still here.";
      else if (data.state !== "accepted") throw Error("Reply receipt is unverified");
      else {
        box.msgs.set("sent-" + data.attempt_id, { id: "sent-" + data.attempt_id, text, direction: "outgoing", mine: true, created_at: new Date().toISOString() });
        box.ask = null; x.message = text; if (String(x.draft || "").trim() === text) delete x.draft;
      }
    } catch (error) {
      const known = { META_REPLY_WINDOW: "Not sent. Facebook allows a reply only within 24 hours.", META_REPLY_THREAD: "Not sent. Facebook could not find this person.",
        META_REFERENCE_STALE: "Not sent. Load new messages, then try again.", META_REPLY_INPUT: "Not sent. Check the text.", META_SETUP_REQUIRED: "Not sent. Connect this Page again." };
      said = typeof error?.code === "string" && Object.hasOwn(known, error.code) ? known[error.code] : "Not confirmed. Check Messenger before you send it again.";
    } finally { box.sending = false; hold(false); }
    if (!live.includes(x)) return;
    if (said) return tell(x, said);
    paintLive(); say("Facebook accepted your reply");
  }
  const safe = v => String(v ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
  function liveBubbles(x) {
    const box = x.live, stamp = at => Number.isFinite(Date.parse(at)) ? new Date(at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "";
    return (box.next ? `<button type="button" class="ghost small chat-older" data-act="olderLiveChat" data-ev="click" data-args="[${x.id}]">Load older messages</button>` : "")
      + liveMsgs(x).map(m => { const out = m.direction === "outgoing"; return `<div class="bubble-group ${out ? "out" : "in"}"><div class="bubble ${out ? "out" : "in"}"><p>${safe(m.text || "Photo or file. Open it on " + liveSite(x))}</p><span class="bubble-meta">${safe([out ? "You" : m.name || x.sender, stamp(m.created_at), m.mine ? "Sent" : ""].filter(Boolean).join(" · "))}</span></div></div>`; }).join("")
      + (box.state ? `<p class="chat-live-state" role="status">${safe(box.state)}</p>` : "");
  }
  window.OmniLiveInbox = { rows: () => same(liveCtx, context()) ? live : [], find: n => live.find(x => x.id === n), load: loadLive, read: readLive, send: sendLive, bubbles: liveBubbles,
    talk: x => liveMsgs(x).slice(-20).map(m => ({ direction: m.direction === "outgoing" ? "outbound" : "inbound", body: m.text })) };
  const visitLive = () => { const b = document.getElementById("in-load"); if (b) b.hidden = !context(); if (screen.classList.contains("active")) void loadLive(false); else if (!context()) dropLive(); };
  new MutationObserver(visitLive).observe(screen, { attributes: true, attributeFilter: ["class"] });
  window.addEventListener("omni:inbox-context-change", visitLive);
  visitLive();
})();
