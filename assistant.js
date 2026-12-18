/* AI Assistant: scoped chat over Copilot, with explicit local shortcuts. */
(() => {
  "use strict";
  const label = "AI Assistant";
  const links = [
    ["composer", "Compose", "compose|composer|new post"],
    ["queue", "Queue", "queue|drafts|post queue"],
    ["calendar", "Calendar", "calendar|planner|schedule"],
    ["inbox", "Inbox", "inbox|messages|dms"],
    ["comments", "Comments", "comments"],
    ["whatsapp", "WhatsApp", "whatsapp"],
    ["analytics", "Analytics", "analytics|reports"],
    ["accounts", "Accounts", "accounts|connections|social accounts"],
    ["outreach", "Outreach", "outreach"],
    ["contacts", "Contacts", "contacts"],
    ["competitors", "Competitors", "competitors"],
    ["library", "Library", "library|templates"],
    ["team", "Team", "team"],
    ["settings", "Settings", "settings"],
    ["support", "Help and support", "support|help|help and support"],
    ["campaigns", "Campaigns", "campaigns"],
    ["sites", "Sites & Funnels", "sites|funnels|sites and funnels"],
  ];
  const make = (tag, name, value) => {
    const node = document.createElement(tag);
    if (name) node.className = name;
    if (value) node.textContent = value;
    return node;
  };
  const button = (value, style, click) => {
    const b = make("button", style, value);
    b.type = "button";
    if (click) b.addEventListener("click", click);
    return b;
  };
  const item = button("", "");
  item.dataset.s = "assistant";
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const use = document.createElementNS(svg.namespaceURI, "use");
  svg.setAttribute("class", "shell-icon");
  svg.setAttribute("aria-hidden", "true");
  use.setAttribute("href", "vendor/design/lucide-nav.svg#message-circle");
  svg.append(use);
  item.append(svg, make("span", "shell-nav-label", label));
  document.querySelector("#nav-group-work").parentElement.append(item);
  const more = button(label, "cmd-item");
  Object.assign(more.dataset, { moreSection: "assistant", act: "closeAndOpen", ev: "click", args: '["more-sheet","assistant"]' });
  document.querySelector('#more-list [data-more-section="library"]').after(more);
  const root = make("section", "section");
  root.id = "s-assistant";
  document.getElementById("main").append(root);

  const hooks = () => window.OmniAppHooks;
  const scope = () => {
    const app = hooks();
    const backend = app?.getBackend?.();
    const ws = app?.getWorkspaceId?.() || null;
    return {
      key: JSON.stringify([app?.getSessionEpoch?.(), Boolean(backend?.token), backend?.url || "", ws]),
      signedIn: Boolean(backend?.token),
      ws,
      writable: Boolean(backend?.token) && (!ws || ["owner", "admin", "editor"].includes(app?.workspaceRole?.(ws))),
      name: ws ? app?.getWorkspaces?.().find(w => String(w.id) === String(ws))?.name || "Team workspace" : "Personal",
    };
  };
  let state;
  const sync = () => {
    const ctx = scope();
    if (!state || state.key !== ctx.key || state.writable !== ctx.writable) {
      state = { ...ctx, threads: [], messages: [], text: "", thread: "", loaded: false, busy: false, notice: "", connectionIssue: "", shortcut: null };
      if (!root.classList.contains("active")) root.replaceChildren();
    }
    return state;
  };
  const current = s => sync() === s;
  const request = (s, path, body) => {
    const url = path + (s.ws ? (path.includes("?") ? "&" : "?") + "workspace_id=" + encodeURIComponent(s.ws) : "");
    return body === undefined ? hooks().beFetch(url, { quietRead: true }) :
      hooks().beFetch(url, { method: "POST", body: JSON.stringify(body) });
  };
  const path = thread => "/api/copilot/threads/" + encodeURIComponent(thread) + "/messages";
  const jump = (route, title) => {
    const a = make("a", "ghost", title);
    a.href = route === "support" ? "help.html" : "#" + route;
    a.addEventListener("click", e => {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      if (route === "support") hooks()?.openSupportDesk?.();
      else hooks()?.openSection?.(route);
    });
    return a;
  };
  const shortcut = value => {
    const name = value.trim().toLowerCase().replace(/[.!?]+$/, "").replace(/^(?:(?:please )?(?:open|show(?: me)?|go to) (?:my |the )?)/, "");
    return links.find(([, , aliases]) => aliases.split("|").includes(name));
  };
  const settle = (s, focus = false) => {
    if (!current(s)) return;
    s.busy = false;
    render();
    if (focus && root.classList.contains("active")) root.querySelector("textarea")?.focus();
  };
  async function load(s, thread = "") {
    if (s.busy) return;
    s.busy = true;
    s.notice = "";
    s.connectionIssue = "";
    s.messages = [];
    s.shortcut = null;
    s.thread = thread;
    render();
    try {
      if (!s.loaded) {
        const capability = await request(s, "/api/copilot/assistant").catch(error => {
          if (error.status === 404) throw new Error("Update your workspace server to use AI chat. Shortcuts still work.");
          throw error;
        });
        if (!current(s)) return;
        if (capability.chat_mode !== "local_ollama") throw new Error("Update your workspace server to use AI chat.");
        const data = await request(s, "/api/copilot/threads");
        if (!current(s)) return;
        s.threads = (data.threads || []).filter(t => t.context?.assistant === true);
        s.loaded = true;
        s.thread = String(s.threads[0]?.id || "");
      }
      if (s.thread) {
        const data = await request(s, path(s.thread) + "?mode=chat");
        if (!current(s)) return;
        s.messages = data.messages || [];
      }
    } catch (error) {
      if (current(s)) {
        s.notice = error.message;
        if (!s.loaded) s.connectionIssue = s.notice;
      }
    } finally {
      settle(s);
    }
  }
  async function submit(s, value) {
    const content = value.trim();
    if (!current(s) || s.busy || !content) return;
    const route = shortcut(content);
    if (route) {
      s.shortcut = route;
      s.notice = "Shortcut ready. No message was sent to a model.";
      s.text = "";
      render();
      root.querySelector(".assistant-shortcut a")?.focus();
      return;
    }
    s.shortcut = null;
    if (!s.writable || !s.loaded) {
      s.notice = !s.signedIn ? "Sign in to a workspace server with AI chat enabled. Workspace shortcuts already work." :
        !s.writable ? "This workspace role can use shortcuts and read its own chat history." :
          s.connectionIssue || "Connect to your updated workspace server before sending chat.";
      render();
      return;
    }
    s.busy = true;
    s.notice = "Waiting for a reply…";
    render();
    try {
      if (!s.thread) {
        const result = await request(s, "/api/copilot/threads", { title: "Assistant conversation", provider: "ollama", context: { assistant: true } });
        if (!current(s)) return;
        s.thread = String(result.thread.id);
        s.threads = [result.thread, ...s.threads];
      }
      const result = await request(s, path(s.thread), { content, action: "chat", save_drafts: false });
      if (!current(s)) return;
      if (!result.assistant_message?.content || result.assistant_message.provider !== "ollama") {
        s.notice = "This server does not support local AI Assistant chat yet. Update it before retrying.";
        return;
      }
      s.messages.push(result.user_message, result.assistant_message);
      s.text = "";
      s.notice = "Reply received.";
    } catch (error) {
      if (current(s)) s.notice = error.message;
      if (error.code === "COPILOT_CHAT_STALE") {
        s.busy = false;
        const notice = s.notice;
        await load(s, s.thread);
        if (current(s) && !s.notice) s.notice = notice;
      }
    } finally {
      settle(s, true);
    }
  }

  function render() {
    const s = sync();
    if (!root.classList.contains("active")) return;
    const section = make("div", "assistant-page");
    const title = make("h1", "", label);
    title.tabIndex = -1;
    title.id = "assistant-title";
    root.setAttribute("aria-labelledby", title.id);
    section.append(title, make("p", "desc", "Ask for a caption or content plan, or find the right place to work."));
    const context = make("div", "assistant-context");
    context.append(make("strong", "", s.name), make("span", "desc", s.signedIn ?
      "Private to you · replies run on your workspace server" : "Workspace shortcuts available"));
    if (!s.signedIn) context.append(jump("settings", "Set up AI chat"));
    if (s.signedIn && !s.loaded && !s.busy && s.connectionIssue) {
      context.append(make("span", "desc assistant-setup-note", s.connectionIssue));
      context.append(button("Retry history", "ghost", () => void load(s)));
    }
    section.append(context);

    if (s.signedIn) {
      const tools = make("div", "row assistant-thread-tools");
      const history = make("select");
      history.setAttribute("aria-label", "Conversation history");
      const option = make("option", "", "New conversation");
      option.value = "";
      history.append(option);
      for (const t of s.threads) {
        const date = new Date(t.updated_at);
        const time = Number.isFinite(date.getTime()) ? " · " + date.toLocaleString() : "";
        const o = make("option", "", (t.title || "Conversation") + time);
        o.value = String(t.id);
        history.append(o);
      }
      history.value = s.thread;
      history.disabled = s.busy;
      history.addEventListener("change", () => {
        s.text = "";
        void load(s, history.value);
      });
      tools.append(history);
      section.append(tools);
    }

    if (s.messages.length) {
      const log = make("ol", "assistant-messages");
      log.setAttribute("aria-label", "Conversation");
      for (const entry of s.messages.filter(m => m && ["user", "assistant"].includes(m.role))) {
        const row = make("li");
        row.append(make("strong", "", entry.role === "user" ? "You" : label), make("p", "", entry.content));
        if (entry.role === "assistant" && entry.provider === "ollama" && entry.metadata?.action === "chat" && s.writable && entry.content) {
          row.append(button("Use text in Compose", "ghost", () => {
            if (current(s)) void hooks().useAssistantCaption(entry.content, s.ws);
          }));
        }
        log.append(row);
      }
      section.append(log);
    } else {
      section.append(make("p", "desc", s.signedIn ? "Try: Write a short caption announcing a new project." :
        "Start with a shortcut, for example: Open Calendar."));
    }
    const examples = make("div", "row assistant-examples");
    for (const [route, title] of links.filter(([key]) => ["calendar", "inbox", "analytics"].includes(key))) {
      examples.append(jump(route, "Open " + title));
    }
    if (!s.messages.length && !s.shortcut) section.append(examples);
    if (s.shortcut) {
      const result = make("p", "assistant-shortcut");
      result.append(jump(s.shortcut[0], "Open " + s.shortcut[1]));
      section.append(result);
    }

    const form = make("form", "assistant-form");
    const field = make("label", "flabel", "Message");
    const input = make("textarea");
    input.rows = 3;
    input.maxLength = 4000;
    input.required = true;
    input.value = s.text;
    input.readOnly = s.busy;
    input.addEventListener("input", () => { if (current(s)) s.text = input.value; });
    field.append(input);
    const send = button(s.busy ? "Working…" : s.signedIn ? "Send" : "Find a screen", "btn");
    send.type = "submit";
    send.disabled = s.busy;
    const note = make("p", "desc", "Don't include passwords or client data. Chat won't publish, send or schedule anything.");
    const status = make("p", "desc", s.notice);
    status.setAttribute("role", "status");
    form.append(field, send, note, status);
    form.addEventListener("submit", event => {
      event.preventDefault();
      void submit(s, input.value);
    });
    section.append(form);
    const keepTitleFocus = document.activeElement?.id === title.id;
    root.replaceChildren(section);
    if (keepTitleFocus) title.focus({preventScroll:true});
  }
  function enter() {
    const s = sync();
    if (!root.classList.contains("active")) return;
    render();
    if (s.signedIn && !s.loaded && !s.busy && !s.notice) void load(s);
  }
  window.OmniAssistant = Object.freeze({ enter });
  window.addEventListener("omni:inbox-context-change", () => { if (!state || state.key !== scope().key || state.writable !== scope().writable) enter(); });
  window.addEventListener("omni:app-hooks-ready", enter);
})();
