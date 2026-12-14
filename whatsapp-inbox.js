// This view holds customer data only in memory and in the active WhatsApp screen.
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  // Static markup; customer content is rendered with textContent below.
  $("wa-inbox-mount").outerHTML = `
    <section class="panel wa-inbox" aria-labelledby="wa-inbox-title" id="wa-inbox">
      <header class="wa-inbox-head"><div><h3 id="wa-inbox-title">Inbox</h3>
        <p class="hintline">View only. Opening a thread does not send a reply or mark it read.</p></div>
        <div class="wa-inbox-tools">
          <label id="wa-inbox-workspace-label" hidden>Workspace <select id="wa-inbox-workspace"></select></label>
          <button type="button" class="ghost" id="wa-inbox-refresh" hidden>Refresh</button>
        </div>
      </header>
      <p id="wa-inbox-status" role="status">Sign in to view your workspace inbox.</p>
      <button type="button" class="ghost" id="wa-inbox-signin" data-act="openSettings" data-ev="click">Open sign-in settings</button>
      <div class="wa-inbox-grid" id="wa-inbox-grid" hidden>
        <section aria-labelledby="wa-inbox-list-title">
          <h4 id="wa-inbox-list-title">Conversations</h4>
          <ul id="wa-inbox-list" class="wa-inbox-list"></ul>
        </section>
        <section aria-labelledby="wa-inbox-thread-title">
          <h4 id="wa-inbox-thread-title" tabindex="-1">Conversation</h4>
          <p id="wa-inbox-thread-state" role="status">Choose a conversation.</p>
          <ol id="wa-inbox-thread" class="wa-inbox-thread"></ol>
        </section>
      </div>
    </section>
  `;
  const page = $("s-whatsapp"), picker = $("wa-inbox-workspace"), label = $("wa-inbox-workspace-label");
  const refresh = $("wa-inbox-refresh"), signin = $("wa-inbox-signin"), grid = $("wa-inbox-grid");
  const list = $("wa-inbox-list"), thread = $("wa-inbox-thread"), title = $("wa-inbox-thread-title");
  const status = $("wa-inbox-status"), threadState = $("wa-inbox-thread-state");
  const kinds = {image:"Image", audio:"Audio message", video:"Video", document:"Document", sticker:"Sticker", location:"Location"};
  const receipts = {received:"Received", queued:"Queued", sent:"Sent", delivered:"Delivered", read:"Read", failed:"Failed"};
  let epoch = 0, threadEpoch = 0, rows = [], selected = "";
  const auth = () => ({token:backend.token, url:backend.url, workspace:workspaceId});
  const authorized = a => page.classList.contains("active") && a.token && a.token === backend.token &&
    a.url === backend.url && a.workspace === workspaceId;
  const route = () => "/api/workspaces/" + Number(picker.value) + "/whatsapp/inbox";
  const idOk = id => typeof id === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(id);
  const date = value => {
    if (!value) return "";
    const time = new Date(value);
    return Number.isNaN(time.getTime()) ? "" : time.toLocaleString("en",{dateStyle:"medium",timeStyle:"short"});
  };
  const node = (tag, text, className) => {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (className) el.className = className;
    return el;
  };
  const name = row => row.displayName || "WhatsApp contact";
  function resetThread(message = "Choose a conversation.") {
    threadEpoch++;
    selected = "";
    thread.replaceChildren();
    title.textContent = "Conversation";
    threadState.textContent = message;
  }
  function clear() {
    rows = [];
    list.replaceChildren();
    resetThread();
    grid.hidden = true;
  }
  function leave() {
    epoch++;
    clear();
    picker.replaceChildren();
    label.hidden = refresh.hidden = signin.hidden = true;
    status.textContent = "";
  }
  function report(error) {
    if (error?.status === 403) return "You don’t have access to this WhatsApp inbox.";
    if (error?.status === 503) return "WhatsApp Inbox isn’t connected to this workspace. Ask an owner to set up the inbox connection.";
    if (error?.status === 404) return "This WhatsApp Inbox is unavailable on the connected server.";
    return "Couldn’t load the WhatsApp inbox. Check the connection and refresh.";
  }
  function mark() {
    for (const button of list.querySelectorAll("button")) {
      if (button.dataset.conversation === selected) button.setAttribute("aria-current","true");
      else button.removeAttribute("aria-current");
    }
  }
  async function showThread(row, focus = false) {
    if (!idOk(row.id) || !rows.some(x => x.id === row.id)) return;
    const ctx = auth(), seq = ++threadEpoch, path = route() + "/" + encodeURIComponent(row.id);
    selected = row.id;
    mark();
    thread.replaceChildren();
    title.textContent = name(row);
    threadState.textContent = "Loading conversation…";
    if (focus) title.focus();
    try {
      const data = await beFetch(path);
      if (seq !== threadEpoch || !authorized(ctx) || selected !== row.id) return;
      if (!Array.isArray(data.messages)) throw new Error("Inbox response unavailable");
      const messages = data.messages.filter(m => m?.conversationId === row.id);
      threadState.textContent = messages.length ? "" : "No messages in this conversation.";
      const parts = document.createDocumentFragment();
      for (const m of messages) {
        const item = node("li");
        const sender = m.direction === "outbound" ? "Business" : "Customer";
        item.append(node("p",[sender, date(m.timestamp), receipts[m.status]].filter(Boolean).join(" · "),"wa-inbox-message-meta"));
        if (m.kind && m.kind !== "text") item.append(node("p",(kinds[m.kind] || "Attachment") + " · Preview unavailable here"));
        if (typeof m.body === "string" && m.body) item.append(node("p",m.body));
        parts.append(item);
      }
      thread.append(parts);
    } catch (error) {
      if (seq !== threadEpoch || !authorized(ctx) || selected !== row.id) return;
      if (error?.status === 403 || error?.status === 503) {
        clear();
        status.textContent = report(error);
        return;
      }
      resetThread(error?.status === 404 ? "This conversation is no longer available. Refresh the inbox." :
        "Couldn’t load this conversation. Try opening it again.");
      mark();
    }
  }
  async function fetchList(restore = "") {
    const ctx = auth(), seq = ++epoch, path = route();
    clear();
    status.textContent = "Loading WhatsApp inbox…";
    try {
      const data = await beFetch(path);
      if (seq !== epoch || !authorized(ctx)) return;
      if (!Array.isArray(data.conversations)) throw new Error("Inbox response unavailable");
      rows = data.conversations.filter(r => r && idOk(r.id));
      if (!rows.length) {
        status.textContent = "No WhatsApp conversations yet. New messages will appear here after you refresh.";
        return;
      }
      const parts = document.createDocumentFragment();
      for (const row of rows) {
        const item = node("li"), button = node("button",null,"ghost");
        button.type = "button";
        button.dataset.conversation = row.id;
        button.append(node("strong",name(row)));
        const n = Number(row.unreadCount);
        if (Number.isSafeInteger(n) && n > 0) button.append(node("span",n + " unread","meta-text"));
        const when = date(row.lastMessageAt);
        if (when) button.append(node("span",when,"meta-text"));
        button.addEventListener("click", () => showThread(row,true));
        item.append(button); parts.append(item);
      }
      list.append(parts);
      status.textContent = "Showing " + rows.length + (rows.length === 1 ? " conversation." : " conversations.");
      grid.hidden = false;
      const row = rows.find(x => x.id === restore);
      if (row) void showThread(row);
    } catch (error) {
      if (seq === epoch && authorized(ctx)) status.textContent = report(error);
    }
  }
  async function enter() {
    leave();
    if (!page.classList.contains("active")) return;
    if (!backend.token) {
      status.textContent = "Sign in to view your workspace inbox.";
      signin.hidden = false;
      return;
    }
    let scope = auth();
    const seq = epoch;
    status.textContent = "Checking workspace access…";
    refresh.hidden = false;
    // The workspace list is loaded at sign-in but may not have completed on a direct link.
    if (!workspaces.length) {
      try { await loadWorkspaces(); }
      catch (error) {
        if (seq === epoch && authorized(scope)) status.textContent = "Couldn’t load workspaces. Try refreshing.";
        return;
      }
      if (seq !== epoch || scope.token !== backend.token || scope.url !== backend.url || !page.classList.contains("active")) return;
      scope = auth();
    }
    if (seq !== epoch || !authorized(scope)) return;
    const choices = workspaces.filter(w => Number.isSafeInteger(Number(w.id)) && Number(w.id) > 0);
    if (!choices.length) {
      status.textContent = "No workspace is available. Ask a workspace owner for access.";
      return;
    }
    for (const w of choices) {
      const option = node("option",w.name || "Workspace " + Number(w.id));
      option.value = String(Number(w.id));
      picker.append(option);
    }
    picker.value = choices.some(w => Number(w.id) === Number(workspaceId)) ? String(Number(workspaceId)) : picker.options[0].value;
    label.hidden = false;
    await fetchList();
  }
  refresh.addEventListener("click",()=>picker.value ? fetchList(selected) : enter());
  picker.addEventListener("change",()=>fetchList());
  window.OmniWhatsAppInbox = {enter,leave};
  if (page.classList.contains("active")) void enter();
})();
