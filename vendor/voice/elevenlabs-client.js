/* OmniSocial Phase 7 Same-Origin Zero-Dependency ElevenLabs ConvAI WebSocket Client
   and $0 Local Web Speech API Fallback (window.OmniElevenLabsClient).
   Strict Same-Origin CSP: zero external hosts, pure DOM/WebSocket APIs, and a hard
   read-only allowlist for browser client tools (navigate_workspace, load_draft_in_composer,
   highlight_queue_post). Never touches auth tokens or triggers publish actions. */
(function (root, factory) {
  "use strict";
  if (typeof module === "object" && module.exports) {
    module.exports = factory(root);
  } else {
    root.OmniElevenLabsClient = factory(root);
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function (globalScope) {
  "use strict";

  const ALLOWED_CLIENT_TOOLS = Object.freeze([
    "navigate_workspace",
    "load_draft_in_composer",
    "highlight_queue_post",
  ]);

  const ALLOWED_SECTIONS = Object.freeze([
    "dashboard",
    "composer",
    "queue",
    "calendar",
    "library",
    "contacts",
    "outreach",
    "analytics",
    "competitors",
    "campaigns",
    "accounts",
    "team",
  ]);

  const CONTROL_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g;

  function cleanText(raw, maxLen) {
    const limit = Number.isFinite(maxLen) ? maxLen : 4000;
    return String(raw == null ? "" : raw).replace(CONTROL_RE, "").trim().slice(0, limit);
  }

  function isValidSignedWebSocketUrl(urlStr) {
    if (typeof urlStr !== "string" || !urlStr.trim()) return false;
    try {
      const parsed = new URL(urlStr.trim());
      if (parsed.protocol === "wss:") return Boolean(parsed.hostname);
      if (parsed.protocol === "ws:" && (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")) {
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  function bytesToBase64(bytes) {
    if (typeof Buffer !== "undefined" && typeof Buffer.from === "function") {
      return Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString("base64");
    }
    let binary = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return globalScope.btoa(binary);
  }

  function base64ToBytes(b64) {
    if (typeof Buffer !== "undefined" && typeof Buffer.from === "function") {
      return new Uint8Array(Buffer.from(String(b64 || ""), "base64"));
    }
    const bin = globalScope.atob(String(b64 || ""));
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function float32ToPcm16Bytes(float32Array) {
    const out = new Int16Array(float32Array.length);
    for (let i = 0; i < float32Array.length; i++) {
      const s = Math.max(-1, Math.min(1, float32Array[i]));
      out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    return new Uint8Array(out.buffer);
  }

  /**
   * Default read-only / UI-safe browser client tools.
   * Zero access to auth credentials; never changes post status to ready or posted.
   */
  function createDefaultClientTools(hooksProvider) {
    const getHooks = typeof hooksProvider === "function"
      ? hooksProvider
      : () => (globalScope.OmniAppHooks || null);

    return Object.freeze({
      navigate_workspace: async (params) => {
        const p = params && typeof params === "object" ? params : {};
        const section = cleanText(p.section || p.page || "", 40).toLowerCase();
        if (!ALLOWED_SECTIONS.includes(section)) {
          return { ok: false, error: "Section is not in the read-only navigation allowlist." };
        }
        const h = getHooks();
        if (h && typeof h.openSection === "function") {
          h.openSection(section);
          return { ok: true, section, navigated: true };
        }
        return { ok: true, section, navigated: false };
      },

      load_draft_in_composer: async (params) => {
        const p = params && typeof params === "object" ? params : {};
        const h = getHooks();
        if (h && typeof h.openSection === "function") {
          h.openSection("composer");
        }
        const postId = Number(p.post_id);
        if (Number.isInteger(postId) && postId > 0 && h && typeof h.openCalPost === "function") {
          try {
            h.openCalPost(postId);
          } catch {
            // Fall through to populating text/platform fields cleanly
          }
        }
        const doc = globalScope.document;
        if (doc && typeof doc.getElementById === "function") {
          const textEl = doc.getElementById("p-text");
          if (textEl && typeof p.text === "string" && p.text.trim()) {
            textEl.value = cleanText(p.text, 5000);
            if (typeof globalScope.Event === "function") {
              textEl.dispatchEvent(new globalScope.Event("input", { bubbles: true }));
            }
          }
          const platEl = doc.getElementById("p-platform");
          if (platEl && typeof p.platform === "string" && p.platform.trim()) {
            const target = cleanText(p.platform, 60).toLowerCase();
            const opts = platEl.options ? Array.from(platEl.options) : [];
            const match = opts.find((o) => String(o.value || o.textContent || "").trim().toLowerCase() === target);
            if (match) {
              platEl.value = match.value;
              if (typeof globalScope.Event === "function") {
                platEl.dispatchEvent(new globalScope.Event("change", { bubbles: true }));
              }
            }
          }
        }
        if (h && typeof h.renderPreview === "function") {
          try { h.renderPreview(); } catch { /* ignore */ }
        }
        return {
          ok: true,
          loaded: true,
          post_id: Number.isInteger(postId) && postId > 0 ? postId : null,
          requires_hitl: true,
        };
      },

      highlight_queue_post: async (params) => {
        const p = params && typeof params === "object" ? params : {};
        const postId = Number(p.post_id);
        if (!Number.isInteger(postId) || postId <= 0) {
          return { ok: false, error: "Valid integer post_id is required." };
        }
        const h = getHooks();
        if (h && typeof h.openSection === "function") {
          h.openSection("queue");
        }
        const doc = globalScope.document;
        let highlighted = false;
        if (doc && typeof doc.querySelector === "function") {
          const card = doc.querySelector(`[data-post-id="${postId}"], [data-id="${postId}"]`);
          if (card && card.classList) {
            card.classList.add("omni-voice-highlight");
            if (typeof card.scrollIntoView === "function") {
              card.scrollIntoView({ behavior: "smooth", block: "center" });
            }
            highlighted = true;
            setTimeout(() => {
              if (card.classList) card.classList.remove("omni-voice-highlight");
            }, 4000);
          }
        }
        return { ok: true, post_id: postId, highlighted };
      },
    });
  }

  /**
   * Dispatches a browser client tool call strictly through ALLOWED_CLIENT_TOOLS.
   * Any unknown or mutating tool name is denied fail-closed.
   */
  async function dispatchClientTool(toolName, parameters, customTools) {
    const cleanName = cleanText(toolName, 80);
    if (!ALLOWED_CLIENT_TOOLS.includes(cleanName)) {
      return {
        ok: false,
        blocked: true,
        error: `Client tool "${cleanName}" is not permitted by the read-only browser allowlist.`,
      };
    }
    const defaults = createDefaultClientTools();
    const fn = customTools && typeof customTools[cleanName] === "function"
      ? customTools[cleanName]
      : defaults[cleanName];
    if (typeof fn !== "function") {
      return { ok: false, error: `No handler registered for client tool "${cleanName}".` };
    }
    const safeParams = parameters && typeof parameters === "object" && !Array.isArray(parameters)
      ? parameters
      : {};
    try {
      const output = await fn(safeParams);
      return { ok: true, result: output };
    } catch (err) {
      return { ok: false, error: cleanText(err && err.message ? err.message : "Client tool error.", 300) };
    }
  }

  function pickCallback(obj, key, fallback) {
    const val = obj && obj[key];
    return typeof val === "function" ? val : fallback;
  }

  /**
   * Starts a same-origin WebSocket session against an ephemeral ElevenLabs signed URL.
   * API keys are never handled client-side.
   */
  async function startSession(options) {
    const opts = options && typeof options === "object" ? options : {};
    const signedUrl = cleanText(opts.signedUrl || opts.signed_url || "", 4096);
    if (!isValidSignedWebSocketUrl(signedUrl)) {
      throw new Error("A valid wss:// ElevenLabs signedUrl is required.");
    }

    const WebSocketCtor = opts.WebSocketCtor || globalScope.WebSocket;
    if (typeof WebSocketCtor !== "function") {
      throw new Error("WebSocket is not available in this environment.");
    }

    const textOnly = opts.textOnly === true;
    const clientTools = opts.clientTools && typeof opts.clientTools === "object" ? opts.clientTools : null;
    const noop = () => {};
    const handleConnect = pickCallback(opts, "onConnect", noop);
    const handleDisconnect = pickCallback(opts, "onDisconnect", noop);
    const handleMessage = pickCallback(opts, "onMessage", noop);
    const handleUserTranscript = pickCallback(opts, "onUserTranscript", noop);
    const handleClientTool = pickCallback(opts, "onClientTool", noop);
    const handleAudio = pickCallback(opts, "onAudio", noop);
    const handleError = pickCallback(opts, "onError", noop);

    let status = "connecting";
    let conversationId = cleanText(opts.conversationId || "", 128) || null;
    let muted = false;
    let audioCtx = null;
    let mediaStream = null;
    let scriptNode = null;
    let activeSources = [];
    let nextPlayTime = 0;

    const ws = new WebSocketCtor(signedUrl);

    function sendJson(payload) {
      if (ws && ws.readyState === 1) {
        ws.send(JSON.stringify(payload));
        return true;
      }
      return false;
    }

    function stopQueuedAudio() {
      for (const src of activeSources) {
        try { src.stop(); } catch { /* ignore */ }
      }
      activeSources = [];
      if (audioCtx) nextPlayTime = audioCtx.currentTime;
    }

    function playPcm16Chunk(base64Audio, sampleRate) {
      if (muted || textOnly) return;
      const AudioContextCtor = globalScope.AudioContext || globalScope.webkitAudioContext;
      if (typeof AudioContextCtor !== "function") return;
      try {
        if (!audioCtx) audioCtx = new AudioContextCtor();
        const rawBytes = base64ToBytes(base64Audio);
        const pcm16 = new Int16Array(rawBytes.buffer, rawBytes.byteOffset, Math.floor(rawBytes.byteLength / 2));
        if (!pcm16.length) return;
        const rate = Number(sampleRate) || 16000;
        const buffer = audioCtx.createBuffer(1, pcm16.length, rate);
        const channel = buffer.getChannelData(0);
        for (let i = 0; i < pcm16.length; i++) channel[i] = pcm16[i] / 32768;
        const src = audioCtx.createBufferSource();
        src.buffer = buffer;
        src.connect(audioCtx.destination);
        const startAt = Math.max(audioCtx.currentTime, nextPlayTime);
        src.start(startAt);
        nextPlayTime = startAt + buffer.duration;
        activeSources.push(src);
        src.addEventListener("ended", () => {
          activeSources = activeSources.filter((s) => s !== src);
        });
      } catch {
        // Audio playback errors must not crash the session
      }
    }

    async function startMicIfRequested() {
      if (textOnly || opts.enableMicrophone === false) return;
      const nav = globalScope.navigator;
      const AudioContextCtor = globalScope.AudioContext || globalScope.webkitAudioContext;
      if (!nav || !nav.mediaDevices || typeof nav.mediaDevices.getUserMedia !== "function" || typeof AudioContextCtor !== "function") {
        return;
      }
      try {
        mediaStream = await nav.mediaDevices.getUserMedia({ audio: true });
        if (!audioCtx) audioCtx = new AudioContextCtor({ sampleRate: 16000 });
        const source = audioCtx.createMediaStreamSource(mediaStream);
        scriptNode = audioCtx.createScriptProcessor(4096, 1, 1);
        scriptNode.addEventListener("audioprocess", (ev) => {
          if (muted || status !== "connected") return;
          const samples = ev.inputBuffer.getChannelData(0);
          const pcmBytes = float32ToPcm16Bytes(samples);
          sendJson({ user_audio_chunk: bytesToBase64(pcmBytes) });
        });
        source.connect(scriptNode);
        scriptNode.connect(audioCtx.destination);
      } catch (err) {
        handleError(new Error(cleanText(err && err.message ? err.message : "Microphone unavailable; continuing in text mode.", 240)));
      }
    }

    function cleanupMedia() {
      stopQueuedAudio();
      if (scriptNode) {
        try { scriptNode.disconnect(); } catch { /* ignore */ }
        scriptNode = null;
      }
      if (mediaStream && typeof mediaStream.getTracks === "function") {
        for (const t of mediaStream.getTracks()) {
          try { t.stop(); } catch { /* ignore */ }
        }
        mediaStream = null;
      }
      if (audioCtx && typeof audioCtx.close === "function") {
        try { audioCtx.close(); } catch { /* ignore */ }
        audioCtx = null;
      }
    }

    function handleIncomingRaw(rawData) {
      let msg;
      try {
        msg = typeof rawData === "string" ? JSON.parse(rawData) : rawData;
      } catch {
        return;
      }
      if (!msg || typeof msg !== "object") return;

      if (msg.type === "ping") {
        const eventId = msg.ping_event ? msg.ping_event.event_id : msg.event_id;
        sendJson({ type: "pong", event_id: eventId });
        return;
      }

      if (msg.type === "conversation_initiation_metadata") {
        const meta = msg.conversation_initiation_metadata_event || msg;
        if (meta.conversation_id) {
          conversationId = cleanText(meta.conversation_id, 128);
        }
        handleConnect({ conversationId, mode: textOnly ? "text" : "voice" });
        return;
      }

      if (msg.type === "user_transcript") {
        const text = cleanText(
          (msg.user_transcription_event && msg.user_transcription_event.user_transcript) || msg.message || "",
          4000
        );
        if (text) handleUserTranscript({ message: text, source: "elevenlabs" });
        return;
      }

      if (msg.type === "agent_response") {
        const text = cleanText(
          (msg.agent_response_event && msg.agent_response_event.agent_response) || msg.message || "",
          4000
        );
        if (text) handleMessage({ message: text, source: "elevenlabs" });
        return;
      }

      if (msg.type === "audio") {
        const ev = msg.audio_event || msg;
        const b64 = ev.audio_base_64 || ev.audio;
        if (typeof b64 === "string" && b64.length > 0) {
          handleAudio({ audioBase64: b64, eventId: ev.event_id || null });
          playPcm16Chunk(b64, ev.sample_rate || 16000);
        }
        return;
      }

      if (msg.type === "interruption") {
        stopQueuedAudio();
        return;
      }

      if (msg.type === "client_tool_call") {
        const call = msg.client_tool_call || msg;
        const toolName = cleanText(call.tool_name || call.name || "", 80);
        const toolCallId = cleanText(call.tool_call_id || "", 128);
        const params = call.parameters && typeof call.parameters === "object" ? call.parameters : {};

        dispatchClientTool(toolName, params, clientTools).then((outcome) => {
          handleClientTool({ toolName, toolCallId, parameters: params, outcome });
          sendJson({
            type: "client_tool_result",
            tool_call_id: toolCallId,
            result: JSON.stringify(outcome.ok ? outcome.result : { error: outcome.error }),
            is_error: !outcome.ok,
          });
        });
      }
    }

    const readyPromise = new Promise((resolve, reject) => {
      let settled = false;

      const handleOpen = () => {
        status = "connected";
        sendJson({
          type: "conversation_initiation_client_data",
          conversation_config_override: textOnly ? { conversation: { text_only: true } } : undefined,
        });
        startMicIfRequested();
        if (!settled) {
          settled = true;
          resolve();
        }
      };

      const handleSocketMessage = (event) => {
        handleIncomingRaw(event && event.data !== undefined ? event.data : event);
      };

      const handleSocketError = (err) => {
        const e = err instanceof Error ? err : new Error("Voice WebSocket connection error.");
        handleError(e);
        if (!settled) {
          settled = true;
          reject(e);
        }
      };

      const handleSocketClose = (ev) => {
        status = "disconnected";
        cleanupMedia();
        handleDisconnect({
          conversationId,
          code: ev && typeof ev.code === "number" ? ev.code : 1000,
          reason: ev && ev.reason ? cleanText(ev.reason, 200) : "",
        });
      };

      if (typeof ws.addEventListener !== "function") {
        settled = true;
        reject(new Error("WebSocket implementation must support addEventListener."));
        return;
      }
      ws.addEventListener("open", handleOpen);
      ws.addEventListener("message", handleSocketMessage);
      ws.addEventListener("error", handleSocketError);
      ws.addEventListener("close", handleSocketClose);
    });

    await readyPromise;

    return Object.freeze({
      getId: () => conversationId,
      getStatus: () => status,
      isMuted: () => muted,
      setMuted: (flag) => {
        muted = Boolean(flag);
        if (muted) stopQueuedAudio();
      },
      sendUserMessage: (text) => {
        const clean = cleanText(text, 4000);
        if (!clean) return false;
        return sendJson({ type: "user_message", text: clean });
      },
      sendContextualUpdate: (text) => {
        const clean = cleanText(text, 2000);
        if (!clean) return false;
        return sendJson({ type: "contextual_update", text: clean });
      },
      endSession: () => {
        if (status === "disconnected") return;
        status = "disconnected";
        cleanupMedia();
        try { ws.close(1000, "user_ended"); } catch { /* ignore */ }
      },
    });
  }

  /**
   * $0/mo local browser speech & text fallback using Web Speech API (SpeechRecognition + speechSynthesis).
   * Requires zero paid API keys and works offline or paired with /api/voice/local-turn.
   */
  function createLocalSpeechSession(options) {
    const opts = options && typeof options === "object" ? options : {};
    const noop = () => {};
    const handleTranscript = pickCallback(opts, "onTranscript", noop);
    const handleResponse = pickCallback(opts, "onResponse", noop);
    const handleStateChange = pickCallback(opts, "onStateChange", noop);
    const handleError = pickCallback(opts, "onError", noop);
    const handleTurn = pickCallback(opts, "onTurn", null);
    const clientTools = opts.clientTools && typeof opts.clientTools === "object" ? opts.clientTools : null;

    const SpeechRecognitionCtor = opts.SpeechRecognitionCtor
      || globalScope.SpeechRecognition
      || globalScope.webkitSpeechRecognition
      || null;
    const speechSynthesisRef = opts.speechSynthesis || globalScope.speechSynthesis || null;
    const UtteranceCtor = opts.SpeechSynthesisUtteranceCtor || globalScope.SpeechSynthesisUtterance || null;

    let recognition = null;
    let listening = false;
    let muted = false;
    let active = true;

    function speak(text) {
      const clean = cleanText(text, 1000);
      if (!clean || muted || !speechSynthesisRef || typeof UtteranceCtor !== "function") return false;
      try {
        if (typeof speechSynthesisRef.cancel === "function") speechSynthesisRef.cancel();
        const u = new UtteranceCtor(clean);
        u.lang = cleanText(opts.lang || "en-US", 20) || "en-US";
        u.rate = 1.0;
        speechSynthesisRef.speak(u);
        return true;
      } catch {
        return false;
      }
    }

    function cancelSpeech() {
      if (speechSynthesisRef && typeof speechSynthesisRef.cancel === "function") {
        try { speechSynthesisRef.cancel(); } catch { /* ignore */ }
      }
    }

    async function handleLocalTurn(text) {
      const clean = cleanText(text, 4000);
      if (!clean || !active) return null;
      handleTranscript({ message: clean, source: "local_zero_cost" });

      let turnResult;
      if (handleTurn) {
        turnResult = await handleTurn(clean);
      } else {
        // Pure browser-only $0 fallback response when offline or server voice gate is OFF
        const blocked = /\b(publish\s+now|auto[\s-]?publish|spend\s+\$?\d+|send\s+outreach)\b/i.test(clean);
        if (blocked) {
          turnResult = {
            ok: false,
            mode: "local_zero_cost",
            cost_usd: 0,
            reply_text: "Voice agents cannot publish, spend ad budget, or send outreach. Drafts require visual HITL review.",
            client_tools: [],
          };
        } else {
          turnResult = {
            ok: true,
            mode: "local_zero_cost",
            cost_usd: 0,
            reply_text: "Captured your note in local $0 Voice Lab. Open Compose to review and save as a Draft.",
            client_tools: [{ name: "load_draft_in_composer", parameters: { text: clean } }],
          };
        }
      }

      if (turnResult && Array.isArray(turnResult.client_tools)) {
        for (const call of turnResult.client_tools) {
          if (call && call.name) {
            await dispatchClientTool(call.name, call.parameters || {}, clientTools);
          }
        }
      }

      const reply = cleanText((turnResult && turnResult.reply_text) || "", 2000);
      if (reply) {
        handleResponse({ message: reply, source: "local_zero_cost", data: turnResult });
        speak(reply);
      }
      return turnResult;
    }

    function startListening() {
      if (!active) return false;
      if (typeof SpeechRecognitionCtor !== "function") {
        handleError(new Error("Browser Web Speech recognition is unavailable. Use text input below for $0 local mode."));
        return false;
      }
      try {
        recognition = new SpeechRecognitionCtor();
        recognition.lang = cleanText(opts.lang || "en-US", 20) || "en-US";
        recognition.interimResults = false;
        recognition.continuous = false;

        const handleRecResult = (ev) => {
          const results = ev && ev.results;
          const first = results && results[0] && results[0][0];
          const spoken = first && first.transcript ? cleanText(first.transcript, 4000) : "";
          if (spoken) handleLocalTurn(spoken);
        };
        const handleRecEnd = () => {
          listening = false;
          handleStateChange({ listening: false });
        };
        const handleRecError = (ev) => {
          listening = false;
          handleStateChange({ listening: false });
          handleError(new Error(cleanText((ev && ev.error) || "Speech recognition error.", 200)));
        };

        if (typeof recognition.addEventListener !== "function") {
          throw new Error("SpeechRecognition implementation must support addEventListener.");
        }
        recognition.addEventListener("result", handleRecResult);
        recognition.addEventListener("end", handleRecEnd);
        recognition.addEventListener("error", handleRecError);

        recognition.start();
        listening = true;
        handleStateChange({ listening: true });
        return true;
      } catch (err) {
        listening = false;
        handleError(new Error(cleanText(err && err.message ? err.message : "Could not start Web Speech recognition.", 200)));
        return false;
      }
    }

    function stopListening() {
      if (recognition && typeof recognition.stop === "function") {
        try { recognition.stop(); } catch { /* ignore */ }
      }
      listening = false;
      handleStateChange({ listening: false });
    }

    function endSession() {
      active = false;
      stopListening();
      cancelSpeech();
    }

    return Object.freeze({
      mode: "local_zero_cost",
      hasSpeechRecognition: typeof SpeechRecognitionCtor === "function",
      hasSpeechSynthesis: Boolean(speechSynthesisRef && typeof UtteranceCtor === "function"),
      isListening: () => listening,
      setMuted: (flag) => {
        muted = Boolean(flag);
        if (muted) cancelSpeech();
      },
      startListening,
      stopListening,
      speak,
      cancelSpeech,
      sendTextTurn: handleLocalTurn,
      endSession,
    });
  }

  return Object.freeze({
    ALLOWED_CLIENT_TOOLS,
    ALLOWED_SECTIONS,
    isValidSignedWebSocketUrl,
    createDefaultClientTools,
    dispatchClientTool,
    startSession,
    createLocalSpeechSession,
  });
});
