/* OmniSocial Phase 7 Opt-In Conversational Voice Lab Drawer (window.OmniVoiceCopilot).
   Honors Constitution Art. I.4 Hold: stays completely dormant unless GET /api/voice/status
   reports enabled: true OR the user explicitly opens Local $0 Voice Lab test mode.
   Strict Same-Origin CSP: pure DOM construction, class/hidden attributes, addEventListener
   bindings, zero third-party hosts, and zero browser-storage secret persistence. */
(() => {
  "use strict";

  const CONTROL_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g;

  const WORKFLOW_OPTIONS = Object.freeze([
    { id: "briefing_concierge", label: "Content Briefing Concierge (Drafts Only)" },
    { id: "ops_copilot", label: "Live Social Ops Copilot (Read + HITL Proposals)" },
    { id: "client_approval", label: "Client Approval Concierge (Share Link Bound)" },
  ]);

  // Ephemeral runtime state (strictly memory-only; NEVER persisted in localStorage/sessionStorage)
  let initialized = false;
  let serverStatus = null;
  let drawerEl = null;
  let launcherEl = null;
  let openState = false;
  let selectedWorkflow = "ops_copilot";
  let activeMode = "idle"; // idle | local | elevenlabs
  let activeSession = null;
  let activeConversationId = null;
  let transcriptEntries = [];
  let statusLineText = "Dormant (Constitution Art. I.4 Hold).";
  let clientLoaderPromise = null;

  function hooks() {
    return window.OmniAppHooks || null;
  }

  function cleanStr(raw, max) {
    return String(raw == null ? "" : raw).replace(CONTROL_RE, "").trim().slice(0, max || 2000);
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null && text !== "") node.textContent = String(text);
    return node;
  }

  function notify(msg) {
    const h = hooks();
    if (h && typeof h.toast === "function") h.toast(msg);
  }

  function getApiBase() {
    const be = hooks() && typeof hooks().getBackend === "function" ? hooks().getBackend() : null;
    if (be && typeof be.url === "string" && be.url.trim()) {
      return be.url.trim().replace(/\/+$/, "");
    }
    return "";
  }

  function getAuthHeaders() {
    const headers = { "Content-Type": "application/json", Accept: "application/json" };
    const be = hooks() && typeof hooks().getBackend === "function" ? hooks().getBackend() : null;
    if (be && typeof be.token === "string" && be.token.trim()) {
      headers.Authorization = `Bearer ${be.token.trim()}`;
    }
    return headers;
  }

  function getActiveWorkspaceId() {
    const h = hooks();
    return h && typeof h.getWorkspaceId === "function" ? h.getWorkspaceId() : null;
  }

  async function apiRequest(path, options) {
    const opts = options || {};
    const h = hooks();
    if (h && typeof h.beFetch === "function") {
      return h.beFetch(path, opts);
    }
    const base = getApiBase();
    const res = await fetch(`${base}${path}`, {
      method: opts.method || "GET",
      headers: Object.assign(getAuthHeaders(), opts.headers || {}),
      body: opts.body !== undefined ? (typeof opts.body === "string" ? opts.body : JSON.stringify(opts.body)) : undefined,
    });
    const data = await res.json().catch(() => ({ ok: false, error: "Invalid JSON response." }));
    if (!res.ok) {
      const err = new Error(data.error || `Request failed (${res.status})`);
      err.status = res.status;
      err.code = data.code || "";
      err.data = data;
      throw err;
    }
    return data;
  }

  function loadSameOriginVoiceClient() {
    if (window.OmniElevenLabsClient) return Promise.resolve(window.OmniElevenLabsClient);
    if (clientLoaderPromise) return clientLoaderPromise;
    clientLoaderPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "vendor/voice/elevenlabs-client.js";
      script.async = true;
      script.addEventListener("load", () => {
        if (window.OmniElevenLabsClient) {
          resolve(window.OmniElevenLabsClient);
        } else {
          clientLoaderPromise = null;
          reject(new Error("Same-origin voice client failed to register."));
        }
      });
      script.addEventListener("error", () => {
        clientLoaderPromise = null;
        reject(new Error("Could not load vendor/voice/elevenlabs-client.js."));
      });
      document.head.appendChild(script);
    });
    return clientLoaderPromise;
  }

  async function fetchServerStatus() {
    try {
      const data = await apiRequest("/api/voice/status", { method: "GET" });
      serverStatus = data && typeof data === "object" ? data : { ok: false, enabled: false };
    } catch {
      serverStatus = {
        ok: true,
        enabled: false,
        constitution_hold: true,
        hold_notice: "Voice AI backend is offline or disabled (OMNI_VOICE_ENABLED=0). Local $0 browser test mode remains optional.",
        local_fallback: { available: true, cost: "$0/mo" },
      };
    }
    return serverStatus;
  }

  function appendEntry(role, text) {
    const clean = cleanStr(text, 2000);
    if (!clean) return;
    transcriptEntries.push({
      role,
      text: clean,
      at: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    });
    if (transcriptEntries.length > 60) transcriptEntries.shift();
    renderTranscript();
  }

  function setStatusText(text) {
    statusLineText = cleanStr(text, 240);
    if (!drawerEl) return;
    const node = drawerEl.querySelector("[data-voice-status-line]");
    if (node) node.textContent = statusLineText;
  }

  function renderTranscript() {
    if (!drawerEl) return;
    const list = drawerEl.querySelector("[data-voice-log]");
    if (!list) return;
    list.replaceChildren();
    if (!transcriptEntries.length) {
      list.appendChild(el("p", "sub", "No voice turns yet. Drafts and reschedule proposals always land in Blocking HITL."));
      return;
    }
    for (const entry of transcriptEntries) {
      const row = el("div", "voice-lab-entry");
      row.dataset.role = entry.role;
      const head = el("div", "voice-lab-entry-head");
      head.appendChild(el("strong", "", entry.role === "user" ? "You" : (entry.role === "tool" ? "UI Action" : "Voice Copilot")));
      head.appendChild(el("span", "sub", ` · ${entry.at}`));
      row.appendChild(head);
      row.appendChild(el("p", "", entry.text));
      list.appendChild(row);
    }
  }

  function updateModeControls() {
    if (!drawerEl) return;
    const enabled = Boolean(serverStatus && serverStatus.enabled === true);
    const byokReady = enabled && Boolean(serverStatus && serverStatus.byok_configured === true);

    const holdBox = drawerEl.querySelector("[data-voice-hold-banner]");
    if (holdBox) {
      holdBox.hidden = enabled;
      holdBox.textContent = cleanStr(
        (serverStatus && serverStatus.hold_notice)
          || "Constitution Art. I.4 Hold: OMNI_VOICE_ENABLED=0. ElevenLabs BYOK is disabled; optional Local $0 mode stays browser-only.",
        320
      );
    }

    const byokBtn = drawerEl.querySelector("[data-voice-start-byok]");
    if (byokBtn) {
      byokBtn.disabled = !byokReady || activeMode !== "idle";
      byokBtn.title = byokReady
        ? "Connect via server-minted ephemeral signed URL (ElevenLabs BYOK)"
        : "Requires OMNI_VOICE_ENABLED=1 and server-side ELEVENLABS_API_KEY";
    }

    const localBtn = drawerEl.querySelector("[data-voice-start-local]");
    if (localBtn) {
      localBtn.disabled = activeMode !== "idle";
    }

    const micBtn = drawerEl.querySelector("[data-voice-mic-btn]");
    if (micBtn) {
      micBtn.disabled = activeMode !== "local";
    }

    const endBtn = drawerEl.querySelector("[data-voice-end-btn]");
    if (endBtn) {
      endBtn.disabled = activeMode === "idle";
    }
  }

  async function endActiveSession() {
    const cid = activeConversationId;
    const prevMode = activeMode;
    if (activeSession && typeof activeSession.endSession === "function") {
      try { activeSession.endSession(); } catch { /* ignore */ }
    }
    activeSession = null;
    activeConversationId = null;
    activeMode = "idle";

    if (cid && prevMode === "elevenlabs" && serverStatus && serverStatus.enabled) {
      apiRequest(`/api/voice/session/${encodeURIComponent(cid)}/end`, { method: "POST" }).catch(() => {});
    }
    setStatusText("Voice session ended.");
    updateModeControls();
  }

  async function startLocalMode() {
    await endActiveSession();
    const client = await loadSameOriginVoiceClient();
    const wsId = getActiveWorkspaceId();
    const serverEnabled = Boolean(serverStatus && serverStatus.enabled === true);

    activeMode = "local";
    activeSession = client.createLocalSpeechSession({
      clientTools: client.createDefaultClientTools(),
      onTranscript: (t) => appendEntry("user", t.message),
      onResponse: (r) => appendEntry("agent", r.message),
      onStateChange: (st) => {
        setStatusText(st.listening ? "Listening via browser Web Speech ($0/mo)..." : "Local $0 Voice Lab active (text or mic).");
      },
      onError: (err) => {
        setStatusText(err.message);
        notify(err.message);
      },
      onTurn: serverEnabled && wsId
        ? async (spokenText) => {
            try {
              return await apiRequest("/api/voice/local-turn", {
                method: "POST",
                body: {
                  workspace_id: wsId,
                  workflow: selectedWorkflow,
                  transcript: spokenText,
                },
              });
            } catch (err) {
              return {
                ok: false,
                mode: "local_zero_cost",
                cost_usd: 0,
                reply_text: err.message || "Local voice turn blocked.",
                client_tools: [],
              };
            }
          }
        : null,
    });

    setStatusText("Local $0 Voice Lab active (Web Speech API / text fallback, zero paid keys).");
    updateModeControls();
    return activeSession;
  }

  async function startElevenLabsSession(options) {
    const opts = options || {};
    await fetchServerStatus();
    if (!serverStatus || serverStatus.enabled !== true) {
      const msg = "Voice AI module is disabled (OMNI_VOICE_ENABLED=0). Use Local $0 Mode instead.";
      setStatusText(msg);
      notify(msg);
      throw new Error(msg);
    }

    const wsId = Number(opts.workspaceId || getActiveWorkspaceId());
    if (!Number.isInteger(wsId) || wsId <= 0) {
      const msg = "Select an active workspace before starting a Voice Lab session.";
      setStatusText(msg);
      notify(msg);
      throw new Error(msg);
    }

    await endActiveSession();
    setStatusText("Requesting ephemeral signed URL from server...");
    const client = await loadSameOriginVoiceClient();

    const payload = {
      workspace_id: wsId,
      agent_role: opts.workflow || selectedWorkflow,
      ...(opts.agentId ? { agent_id: opts.agentId } : {}),
      ...(opts.shareToken ? { share_token: opts.shareToken } : {}),
    };

    const sessionData = await apiRequest("/api/voice/session", {
      method: "POST",
      body: payload,
    });

    activeConversationId = sessionData.conversation_id;
    activeMode = "elevenlabs";

    activeSession = await client.startSession({
      signedUrl: sessionData.signed_url,
      conversationId: sessionData.conversation_id,
      textOnly: Boolean(opts.textOnly),
      clientTools: client.createDefaultClientTools(),
      onConnect: () => setStatusText(`Connected (${sessionData.agent_role}) · Draft/Review HITL only.`),
      onDisconnect: () => {
        activeSession = null;
        activeConversationId = null;
        activeMode = "idle";
        setStatusText("Disconnected.");
        updateModeControls();
      },
      onUserTranscript: (t) => appendEntry("user", t.message),
      onMessage: (m) => appendEntry("agent", m.message),
      onClientTool: (ev) => {
        appendEntry("tool", `${ev.toolName}: ${ev.outcome && ev.outcome.ok ? "applied" : "blocked"}`);
      },
      onError: (err) => {
        setStatusText(err.message);
        notify(err.message);
      },
    });

    updateModeControls();
    return activeSession;
  }

  function ensureDrawerDom() {
    if (drawerEl && drawerEl.isConnected) return drawerEl;

    const section = el("section", "card voice-lab-drawer");
    section.id = "omni-voice-lab-drawer";
    section.setAttribute("role", "dialog");
    section.setAttribute("aria-label", "Opt-In Voice Lab");
    section.hidden = true;

    const header = el("div", "voice-lab-header");
    const titleWrap = el("div", "");
    titleWrap.appendChild(el("h2", "", "Voice Lab (Opt-In)"));
    titleWrap.appendChild(
      el("p", "sub", "Draft & Review Only · Voice agents cannot publish, approve spend, or send outreach.")
    );
    const closeBtn = el("button", "ghost small", "Close");
    closeBtn.type = "button";
    closeBtn.addEventListener("click", () => close());
    header.appendChild(titleWrap);
    header.appendChild(closeBtn);
    section.appendChild(header);

    const holdBanner = el("div", "notice voice-lab-hold");
    holdBanner.setAttribute("data-voice-hold-banner", "true");
    section.appendChild(holdBanner);

    const wfRow = el("div", "voice-lab-row");
    const wfLabel = el("label", "", "Workflow");
    wfLabel.htmlFor = "omni-voice-workflow";
    const wfSelect = el("select", "");
    wfSelect.id = "omni-voice-workflow";
    for (const wf of WORKFLOW_OPTIONS) {
      const opt = el("option", "", wf.label);
      opt.value = wf.id;
      if (wf.id === selectedWorkflow) opt.selected = true;
      wfSelect.appendChild(opt);
    }
    wfSelect.addEventListener("change", () => {
      selectedWorkflow = wfSelect.value;
    });
    wfRow.appendChild(wfLabel);
    wfRow.appendChild(wfSelect);
    section.appendChild(wfRow);

    const actions = el("div", "voice-lab-actions");
    const localBtn = el("button", "btn small", "Test Local $0 Mode");
    localBtn.type = "button";
    localBtn.setAttribute("data-voice-start-local", "true");
    localBtn.addEventListener("click", () => {
      startLocalMode().catch((err) => notify(err.message));
    });

    const byokBtn = el("button", "ghost small", "Connect ElevenLabs (BYOK)");
    byokBtn.type = "button";
    byokBtn.setAttribute("data-voice-start-byok", "true");
    byokBtn.addEventListener("click", () => {
      startElevenLabsSession().catch((err) => notify(err.message));
    });

    const micBtn = el("button", "ghost small", "Speak (Mic)");
    micBtn.type = "button";
    micBtn.setAttribute("data-voice-mic-btn", "true");
    micBtn.addEventListener("click", () => {
      if (activeMode === "local" && activeSession && typeof activeSession.startListening === "function") {
        activeSession.startListening();
      }
    });

    const endBtn = el("button", "ghost small danger-text", "End Session");
    endBtn.type = "button";
    endBtn.setAttribute("data-voice-end-btn", "true");
    endBtn.addEventListener("click", () => {
      endActiveSession();
    });

    actions.appendChild(localBtn);
    actions.appendChild(byokBtn);
    actions.appendChild(micBtn);
    actions.appendChild(endBtn);
    section.appendChild(actions);

    const statusLine = el("p", "sub voice-lab-status", statusLineText);
    statusLine.setAttribute("role", "status");
    statusLine.setAttribute("data-voice-status-line", "true");
    section.appendChild(statusLine);

    const log = el("div", "voice-lab-log");
    log.setAttribute("data-voice-log", "true");
    section.appendChild(log);

    const form = el("form", "voice-lab-form");
    const input = el("input", "");
    input.type = "text";
    input.placeholder = "Type a voice prompt (e.g. What is due today? or Draft for Bluesky: ...)";
    input.setAttribute("aria-label", "Voice Lab text prompt");
    const sendBtn = el("button", "btn small", "Send");
    sendBtn.type = "submit";
    form.appendChild(input);
    form.appendChild(sendBtn);
    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const text = cleanStr(input.value, 2000);
      if (!text) return;
      input.value = "";
      if (activeMode === "idle") {
        await startLocalMode();
      }
      if (activeMode === "local" && activeSession && typeof activeSession.sendTextTurn === "function") {
        await activeSession.sendTextTurn(text);
      } else if (activeMode === "elevenlabs" && activeSession && typeof activeSession.sendUserMessage === "function") {
        appendEntry("user", text);
        activeSession.sendUserMessage(text);
      }
    });
    section.appendChild(form);

    const mountTarget = document.getElementById("s-campaigns") || document.getElementById("main") || document.body;
    mountTarget.appendChild(section);
    drawerEl = section;
    renderTranscript();
    updateModeControls();
    return drawerEl;
  }

  function mountOptInLauncherIfEnabled() {
    if (!serverStatus || serverStatus.enabled !== true) return;
    if (launcherEl && launcherEl.isConnected) return;
    const host = document.getElementById("s-campaigns");
    if (!host) return;
    const btn = el("button", "ghost small voice-lab-launcher", "Open Voice Lab (Opt-In)");
    btn.type = "button";
    btn.id = "omni-voice-lab-open-btn";
    btn.addEventListener("click", () => open());
    host.appendChild(btn);
    launcherEl = btn;
  }

  async function init(options) {
    const opts = options || {};
    initialized = true;
    // Stay strictly dormant by default: check /api/voice/status and ONLY mount launcher if server reports enabled: true.
    await fetchServerStatus();
    if (serverStatus && serverStatus.enabled === true) {
      mountOptInLauncherIfEnabled();
    } else if (opts.allowLocalPreview === true) {
      ensureDrawerDom();
    }
    window.addEventListener("pagehide", () => {
      endActiveSession();
    }, { once: true });
    return { initialized, enabled: Boolean(serverStatus && serverStatus.enabled === true), status: serverStatus };
  }

  async function open(options) {
    const opts = options || {};
    await fetchServerStatus();
    if ((!serverStatus || serverStatus.enabled !== true) && opts.allowLocalPreview !== true) {
      notify("Voice AI is on hold (OMNI_VOICE_ENABLED=0). Pass { allowLocalPreview: true } to test local $0 mode.");
      return false;
    }
    const drawer = ensureDrawerDom();
    drawer.hidden = false;
    openState = true;
    updateModeControls();
    return true;
  }

  function close() {
    if (drawerEl) drawerEl.hidden = true;
    openState = false;
  }

  function toggle(options) {
    if (openState) {
      close();
      return Promise.resolve(false);
    }
    return open(options);
  }

  function destroy() {
    endActiveSession();
    if (drawerEl && drawerEl.parentNode) drawerEl.remove();
    if (launcherEl && launcherEl.parentNode) launcherEl.remove();
    drawerEl = null;
    launcherEl = null;
    openState = false;
    initialized = false;
  }

  window.OmniVoiceCopilot = Object.freeze({
    init,
    open,
    close,
    toggle,
    checkStatus: fetchServerStatus,
    getStatus: () => ({
      initialized,
      open: openState,
      mode: activeMode,
      workflow: selectedWorkflow,
      serverStatus,
      dormant: !openState && activeMode === "idle" && !(serverStatus && serverStatus.enabled === true),
    }),
    startLocalMode,
    startElevenLabsSession,
    endSession: endActiveSession,
    destroy,
  });
})();
