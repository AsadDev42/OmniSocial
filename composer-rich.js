/* OmniSocial Phase 1 Rich Composer Module (window.OmniComposerRich).
   Features:
   - Detached Per-Channel Composer Tabs (PZ-045)
   - Adaptive Plain/Standard/Markdown/HTML Formatting Toolbar + Zero-CDN Unicode Emoji Picker (PZ-046, PZ-047, PZ-048)
   - Multi-Part Thread & Delayed Comment Builder + Alt Texts (PZ-050)
   - Channel Sets (PZ-060), Synced Signatures (PZ-061), Color Tags (PZ-062),
     Recurring Interval 1-30d (PZ-052), Per-Channel Slots & Next Open Slot (PZ-051)
   - Server-Synced Posting Streak Pill (PZ-067)
   - Inline Text-Anchored Client Review Comments (PZ-112)
   Strict Zero-CDN CSP: pure DOM construction, class/data-attribute styling,
   addEventListener bindings, and zero external CDN URLs. */
(() => {
  "use strict";

  const LOCAL_KEYS = Object.freeze({
    channelSets: "sm-channel-sets",
    signatures: "sm-signatures",
    tags: "sm-post-tags",
    channelSlots: "sm-channel-slots-v1",
  });

  const CONTROL_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g;

  const TAG_PALETTE = Object.freeze([
    { key: "violet", label: "Violet", hex: "#6938dc" },
    { key: "blue", label: "Blue", hex: "#2563eb" },
    { key: "emerald", label: "Emerald", hex: "#059669" },
    { key: "amber", label: "Amber", hex: "#d97706" },
    { key: "rose", label: "Rose", hex: "#e11d48" },
    { key: "teal", label: "Teal", hex: "#0d9488" },
    { key: "indigo", label: "Indigo", hex: "#4f46e5" },
    { key: "slate", label: "Slate", hex: "#475569" },
  ]);

  const THREAD_DELAY_OPTIONS = Object.freeze([
    { value: 0, label: "Immediate (0m)" },
    { value: 1, label: "After 1 min" },
    { value: 5, label: "After 5 min" },
    { value: 15, label: "After 15 min" },
    { value: 30, label: "After 30 min" },
    { value: 60, label: "After 60 min" },
    { value: 120, label: "After 120 min" },
  ]);

  const WEEKDAY_LABELS = Object.freeze([
    { day: 1, short: "Mon" },
    { day: 2, short: "Tue" },
    { day: 3, short: "Wed" },
    { day: 4, short: "Thu" },
    { day: 5, short: "Fri" },
    { day: 6, short: "Sat" },
    { day: 0, short: "Sun" },
  ]);

  const EMOJI_CATEGORIES = Object.freeze([
    {
      id: "popular",
      label: "Popular",
      items: [
        ["✨", "sparkles"], ["🚀", "rocket launch"], ["🔥", "fire hot"], ["💡", "idea bulb"],
        ["✅", "check done"], ["🎯", "target goal"], ["👏", "clap applause"], ["🙌", "celebrate hands"],
        ["❤️", "heart love"], ["👍", "thumbs up ok"], ["⚡", "lightning fast"], ["🎉", "party confetti"],
      ],
    },
    {
      id: "work",
      label: "Work",
      items: [
        ["📌", "pin note"], ["📝", "memo write"], ["📅", "calendar date"], ["⏰", "alarm time"],
        ["💼", "briefcase business"], ["💻", "laptop code"], ["🛠️", "tools build"], ["📦", "package ship"],
        ["🔗", "link chain"], ["🧵", "thread yarn"], ["📣", "megaphone announce"], ["📬", "mailbox newsletter"],
      ],
    },
    {
      id: "growth",
      label: "Growth",
      items: [
        ["📈", "chart up growth"], ["📊", "bar chart analytics"], ["🏆", "trophy win"], ["⭐", "star rating"],
        ["🧭", "compass guide"], ["🔍", "search magnifying"], ["💎", "gem quality"], ["🌱", "seedling grow"],
        ["🌍", "globe world"], ["🤝", "handshake partner"], ["💬", "speech comment"], ["🔔", "bell alert"],
      ],
    },
    {
      id: "arrows",
      label: "Symbols",
      items: [
        ["➡️", "arrow right"], ["⬇️", "arrow down"], ["↩️", "reply arrow"], ["🔁", "repeat cycle"],
        ["▶️", "play video"], ["⏸️", "pause"], ["1️⃣", "one"], ["2️⃣", "two"],
        ["3️⃣", "three"], ["✔️", "check mark"], ["❗", "exclamation"], ["❓", "question"],
      ],
    },
  ]);

  const EDITOR_MODE_LABELS = Object.freeze({
    plain: "Plain text",
    standard: "Standard",
    markdown: "Markdown",
    html: "HTML",
  });

  // Runtime state
  let mounted = false;
  let activeTab = "__global__";
  let activeTextarea = null;
  let emojiOpen = false;
  let emojiCategory = "popular";
  let emojiQuery = "";
  let activeModal = null;
  let activeModalOpener = null;

  // Post-level Phase 1 state
  let state = createEmptyState();

  // Cached synced collections
  let channelSets = [];
  let signatures = [];
  let tags = [];
  let streakInfo = null;
  let activeShareSession = null;
  let shareInlineComments = [];
  let shareAnchorDraft = null;
  let shareReplyParentId = null;

  function createEmptyState() {
    return {
      post_group_id: "",
      detached: {}, // platformName -> { detached: boolean, text: string, date: string, time: string, platform_meta: {} }
      thread_items: [], // [{ text, media, alt_text }]
      main_alt_text: "",
      thread_delay_minutes: 0,
      signature_id: "",
      customer_id: "",
      repeat_every_days: 0,
      tag_ids: [],
    };
  }

  function hooks() {
    return window.OmniAppHooks || null;
  }

  function cc() {
    return window.OmniChannelConnect || null;
  }

  function autoUi() {
    return window.OmniAutomationsUI || null;
  }

  function isSignedIn() {
    return Boolean(hooks()?.getBackend?.()?.token);
  }

  function activeWorkspaceId() {
    const compWs = document.getElementById("p-workspace")?.value;
    if (compWs) return Number(compWs) || compWs;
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

  function cleanStr(v, max = 1000) {
    return String(v == null ? "" : v).replace(CONTROL_RE, "").trim().slice(0, max);
  }

  function genId(prefix) {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return prefix + crypto.randomUUID().slice(0, 12);
    }
    return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function colorKeyFromHex(raw) {
    const val = String(raw || "").trim().toLowerCase();
    const byKey = TAG_PALETTE.find((p) => p.key === val);
    if (byKey) return byKey.key;
    const byHex = TAG_PALETTE.find((p) => p.hex === val);
    if (byHex) return byHex.key;
    if (/^#[0-9a-f]{6}$/.test(val)) {
      const r = parseInt(val.slice(1, 3), 16);
      const g = parseInt(val.slice(3, 5), 16);
      const b = parseInt(val.slice(5, 7), 16);
      let best = TAG_PALETTE[0];
      let bestDist = Infinity;
      for (const p of TAG_PALETTE) {
        const pr = parseInt(p.hex.slice(1, 3), 16);
        const pg = parseInt(p.hex.slice(3, 5), 16);
        const pb = parseInt(p.hex.slice(5, 7), 16);
        const d = (r - pr) ** 2 + (g - pg) ** 2 + (b - pb) ** 2;
        if (d < bestDist) {
          bestDist = d;
          best = p;
        }
      }
      return best.key;
    }
    return "violet";
  }

  function hexFromColorKey(key) {
    return (TAG_PALETTE.find((p) => p.key === key) || TAG_PALETTE[0]).hex;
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

  function safeLocalWrite(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  function notify(msg) {
    hooks()?.toast?.(msg);
  }

  function markDraftDirty() {
    hooks()?.saveComposerDraft?.();
    hooks()?.renderPreview?.();
    hooks()?.updateCount?.();
  }

  function activePlatformName() {
    if (activeTab !== "__global__") return activeTab;
    return document.getElementById("p-platform")?.value || "Instagram";
  }

  function activeEditorMode() {
    const plat = activePlatformName();
    const spec = cc()?.findChannel?.(plat);
    const mode = spec?.editorMode || "plain";
    return Object.hasOwn(EDITOR_MODE_LABELS, mode) ? mode : "plain";
  }

  function getSelectedPlatforms() {
    const primary = document.getElementById("p-platform")?.value || "Instagram";
    const cross = typeof window.__crossSelection === "function" ? window.__crossSelection() : [];
    const list = [primary];
    for (const p of cross) {
      if (p && !list.includes(p)) list.push(p);
    }
    for (const p of Object.keys(state.detached)) {
      if (state.detached[p]?.detached && !list.includes(p)) list.push(p);
    }
    return list;
  }

  function ensurePostGroupId() {
    const hasDetached = Object.values(state.detached).some((entry) => entry && entry.detached);
    if (hasDetached && !state.post_group_id) {
      state.post_group_id = genId("grp_");
    }
    return state.post_group_id;
  }

  // ---------- Modal Helper (Accessible dialog.ask, pure DOM) ----------

  function closeModal() {
    if (!activeModal) return;
    const dlg = activeModal;
    if (dlg.open) dlg.close();
    dlg.remove();
    activeModal = null;
    if (activeModalOpener && typeof activeModalOpener.focus === "function" && activeModalOpener.isConnected) {
      activeModalOpener.focus();
    }
    activeModalOpener = null;
  }

  function openModal(titleText, subtitleText, buildBody, opener) {
    closeModal();
    activeModalOpener = opener || document.activeElement;
    const dlg = el("dialog", "ask cr-dialog");
    dlg.setAttribute("aria-labelledby", "cr-modal-title");
    activeModal = dlg;

    const pad = el("div", "ask-pad");
    const head = el("div", "cr-modal-head");
    const titleWrap = el("div");
    const h2 = el("h2", "sheet-title", titleText);
    h2.id = "cr-modal-title";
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

  // ---------- Unicode Emphasis Helpers (Standard Mode) ----------

  function toUnicodeStyled(str, mode) {
    const boldUpper = 0x1D5D4;
    const boldLower = 0x1D5EE;
    const boldDigit = 0x1D7EC;
    const italUpper = 0x1D608;
    const italLower = 0x1D622;
    let out = "";
    for (const ch of str) {
      const code = ch.codePointAt(0);
      if (mode === "bold") {
        if (code >= 65 && code <= 90) out += String.fromCodePoint(boldUpper + (code - 65));
        else if (code >= 97 && code <= 122) out += String.fromCodePoint(boldLower + (code - 97));
        else if (code >= 48 && code <= 57) out += String.fromCodePoint(boldDigit + (code - 48));
        else out += ch;
      } else {
        if (code >= 65 && code <= 90) out += String.fromCodePoint(italUpper + (code - 65));
        else if (code >= 97 && code <= 122) out += String.fromCodePoint(italLower + (code - 97));
        else out += ch;
      }
    }
    return out;
  }

  function stripMarkup(text) {
    return String(text || "")
      .replace(/<\/?(?:b|strong|i|em|code|h[1-6]|ul|ol|li|p|br|a)\b[^>]*>/gi, "")
      .replace(/\*\*(.*?)\*\*/g, "$1")
      .replace(/\*(.*?)\*/g, "$1")
      .replace(/`([^`]+)`/g, "$1")
      .replace(/^#{1,6}\s+/gm, "");
  }

  function targetTextarea() {
    if (activeTextarea && activeTextarea.isConnected && !activeTextarea.closest("[hidden]")) {
      return activeTextarea;
    }
    if (activeTab !== "__global__") {
      const detTa = document.getElementById("cr-detached-text");
      if (detTa && detTa.isConnected && !detTa.closest("[hidden]")) return detTa;
    }
    return document.getElementById("p-text");
  }

  function applyTextTransform(transformFn) {
    const ta = targetTextarea();
    if (!ta) return;
    const start = ta.selectionStart ?? ta.value.length;
    const end = ta.selectionEnd ?? ta.value.length;
    const before = ta.value.slice(0, start);
    const selected = ta.value.slice(start, end);
    const after = ta.value.slice(end);
    const result = transformFn(selected, before, after);
    if (!result || typeof result.insert !== "string") return;
    ta.value = before + result.insert + after;
    const caretStart = start + (result.selStart ?? result.insert.length);
    const caretEnd = start + (result.selEnd ?? result.insert.length);
    ta.focus();
    try {
      ta.setSelectionRange(caretStart, caretEnd);
    } catch {
      // Ignore selection range errors on detached nodes
    }
    ta.dispatchEvent(new Event("input", { bubbles: true }));
  }

  // ---------- 1. Adaptive Formatting Toolbar + Zero-CDN Emoji Picker (PZ-046..PZ-048) ----------

  function toolbarActionsForMode(mode) {
    if (mode === "markdown") {
      return [
        { id: "bold", label: "B", title: "Bold (**text**)", run: () => applyTextTransform((s) => ({ insert: `**${s || "bold text"}**`, selStart: 2, selEnd: 2 + (s || "bold text").length })) },
        { id: "italic", label: "I", title: "Italic (*text*)", run: () => applyTextTransform((s) => ({ insert: `*${s || "italic text"}*`, selStart: 1, selEnd: 1 + (s || "italic text").length })) },
        { id: "heading", label: "H2", title: "Heading (## )", run: () => applyTextTransform((s) => ({ insert: `## ${s || "Heading"}` })) },
        { id: "link", label: "Link", title: "Markdown link", run: () => applyTextTransform((s) => ({ insert: `[${s || "link text"}](https://example.com)` })) },
        { id: "code", label: "Code", title: "Inline code", run: () => applyTextTransform((s) => ({ insert: `\`${s || "code"}\`` })) },
        { id: "list", label: "List", title: "Bullet list", run: () => applyTextTransform((s) => ({ insert: (s || "List item").split("\n").map((l) => `- ${l}`).join("\n") })) },
        { id: "quote", label: "Quote", title: "Blockquote", run: () => applyTextTransform((s) => ({ insert: `> ${s || "Quote"}` })) },
      ];
    }
    if (mode === "html") {
      return [
        { id: "bold", label: "B", title: "Bold (<b>)", run: () => applyTextTransform((s) => ({ insert: `<b>${s || "bold text"}</b>`, selStart: 3, selEnd: 3 + (s || "bold text").length })) },
        { id: "italic", label: "I", title: "Italic (<i>)", run: () => applyTextTransform((s) => ({ insert: `<i>${s || "italic text"}</i>`, selStart: 3, selEnd: 3 + (s || "italic text").length })) },
        { id: "heading", label: "H2", title: "Heading (<h2>)", run: () => applyTextTransform((s) => ({ insert: `<h2>${s || "Heading"}</h2>` })) },
        { id: "link", label: "Link", title: "HTML link", run: () => applyTextTransform((s) => ({ insert: `<a href="https://example.com">${s || "link text"}</a>` })) },
        { id: "code", label: "Code", title: "Inline code", run: () => applyTextTransform((s) => ({ insert: `<code>${s || "code"}</code>` })) },
        { id: "list", label: "List", title: "HTML list", run: () => applyTextTransform((s) => ({ insert: `<ul>\n${(s || "List item").split("\n").map((l) => `  <li>${l}</li>`).join("\n")}\n</ul>` })) },
      ];
    }
    if (mode === "standard") {
      return [
        { id: "bold", label: "B", title: "Unicode bold", run: () => applyTextTransform((s) => ({ insert: toUnicodeStyled(s || "Bold", "bold") })) },
        { id: "italic", label: "I", title: "Unicode italic", run: () => applyTextTransform((s) => ({ insert: toUnicodeStyled(s || "Italic", "italic") })) },
        { id: "list", label: "Bullets", title: "Bullet list", run: () => applyTextTransform((s) => ({ insert: (s || "Key point").split("\n").map((l) => `• ${l}`).join("\n") })) },
        { id: "link", label: "Link", title: "Insert URL placeholder", run: () => applyTextTransform((s) => ({ insert: s ? `${s} https://` : "https://" })) },
      ];
    }
    return [
      { id: "list", label: "Bullets", title: "Bullet list", run: () => applyTextTransform((s) => ({ insert: (s || "Point").split("\n").map((l) => `• ${l}`).join("\n") })) },
      { id: "hashtag", label: "#Tag", title: "Insert hashtag", run: () => applyTextTransform((s) => ({ insert: s ? `#${s.replace(/^#+/, "")}` : "#" })) },
      { id: "plain", label: "Clean", title: "Strip Markdown/HTML tags", run: () => applyTextTransform((s) => ({ insert: stripMarkup(s) })) },
    ];
  }

  function renderFormattingToolbar() {
    const bar = document.getElementById("cr-format-bar");
    if (!bar) return;
    const mode = activeEditorMode();
    const actions = toolbarActionsForMode(mode);

    const frag = document.createDocumentFragment();
    const left = el("div", "cr-format-btns");
    left.setAttribute("role", "toolbar");
    left.setAttribute("aria-label", `Formatting toolbar (${EDITOR_MODE_LABELS[mode]})`);

    for (const act of actions) {
      const btn = el("button", "ghost small cr-fmt-btn", act.label);
      btn.type = "button";
      btn.title = act.title;
      btn.setAttribute("aria-label", act.title);
      btn.addEventListener("click", act.run);
      left.appendChild(btn);
    }

    const emojiBtn = el("button", "ghost small cr-fmt-btn", "Emoji");
    emojiBtn.type = "button";
    emojiBtn.id = "cr-emoji-toggle";
    emojiBtn.setAttribute("aria-expanded", String(emojiOpen));
    emojiBtn.setAttribute("aria-controls", "cr-emoji-popover");
    emojiBtn.addEventListener("click", () => {
      emojiOpen = !emojiOpen;
      renderEmojiPopover();
      emojiBtn.setAttribute("aria-expanded", String(emojiOpen));
    });
    left.appendChild(emojiBtn);

    const modeBadge = el("span", "cr-mode-badge", EDITOR_MODE_LABELS[mode]);
    modeBadge.dataset.editorMode = mode;
    modeBadge.title = `Active editor mode for ${activePlatformName()}`;

    frag.append(left, modeBadge);
    bar.replaceChildren(frag);
  }

  function renderEmojiPopover() {
    const pop = document.getElementById("cr-emoji-popover");
    if (!pop) return;
    pop.hidden = !emojiOpen;
    if (!emojiOpen) {
      pop.replaceChildren();
      return;
    }

    const frag = document.createDocumentFragment();
    const head = el("div", "cr-emoji-head");
    const search = el("input");
    search.type = "search";
    search.placeholder = "Filter emojis (e.g. rocket, chart, link)";
    search.setAttribute("aria-label", "Filter emojis");
    search.value = emojiQuery;
    search.addEventListener("input", () => {
      emojiQuery = search.value;
      paintEmojiGrid(grid);
    });
    const closeBtn = el("button", "ghost small", "Close");
    closeBtn.type = "button";
    closeBtn.addEventListener("click", () => {
      emojiOpen = false;
      renderEmojiPopover();
      document.getElementById("cr-emoji-toggle")?.setAttribute("aria-expanded", "false");
      document.getElementById("cr-emoji-toggle")?.focus();
    });
    head.append(search, closeBtn);
    frag.appendChild(head);

    const tabs = el("div", "chips cr-emoji-tabs");
    tabs.setAttribute("role", "group");
    tabs.setAttribute("aria-label", "Emoji categories");
    for (const cat of EMOJI_CATEGORIES) {
      const btn = el("button", "chipbtn", cat.label);
      btn.type = "button";
      btn.setAttribute("aria-pressed", String(emojiCategory === cat.id));
      btn.addEventListener("click", () => {
        emojiCategory = cat.id;
        renderEmojiPopover();
      });
      tabs.appendChild(btn);
    }
    frag.appendChild(tabs);

    const grid = el("div", "cr-emoji-grid");
    paintEmojiGrid(grid);
    frag.appendChild(grid);

    pop.replaceChildren(frag);
  }

  function paintEmojiGrid(grid) {
    const q = emojiQuery.trim().toLowerCase();
    const pool = q
      ? EMOJI_CATEGORIES.flatMap((c) => c.items).filter(([, kw]) => kw.includes(q))
      : (EMOJI_CATEGORIES.find((c) => c.id === emojiCategory) || EMOJI_CATEGORIES[0]).items;

    const frag = document.createDocumentFragment();
    if (!pool.length) {
      frag.appendChild(el("p", "meta-text", "No matching emojis."));
    } else {
      for (const [glyph, kw] of pool) {
        const btn = el("button", "cr-emoji-btn", glyph);
        btn.type = "button";
        btn.title = kw;
        btn.setAttribute("aria-label", `Insert ${kw}`);
        btn.addEventListener("click", () => {
          applyTextTransform(() => ({ insert: glyph }));
          emojiOpen = false;
          renderEmojiPopover();
          document.getElementById("cr-emoji-toggle")?.setAttribute("aria-expanded", "false");
        });
        frag.appendChild(btn);
      }
    }
    grid.replaceChildren(frag);
  }

  // ---------- 2. Detached Per-Channel Composer Tabs (PZ-045) ----------

  function getDetachedEntry(plat) {
    if (!state.detached[plat]) {
      state.detached[plat] = { detached: false, text: "", date: "", time: "", platform_meta: {} };
    }
    return state.detached[plat];
  }

  function renderDetachedTabs() {
    const tabBar = document.getElementById("cr-channel-tabs");
    const panel = document.getElementById("cr-detached-panel");
    const variantSlot = document.getElementById("cr-variants-mount");
    if (!tabBar || !panel) return;

    const platforms = getSelectedPlatforms();
    if (activeTab !== "__global__" && !platforms.includes(activeTab)) {
      activeTab = "__global__";
    }

    const frag = document.createDocumentFragment();
    const globalBtn = el("button", "cr-tab-btn", "Global");
    globalBtn.type = "button";
    globalBtn.setAttribute("role", "tab");
    globalBtn.setAttribute("aria-selected", String(activeTab === "__global__"));
    globalBtn.addEventListener("click", () => {
      activeTab = "__global__";
      activeTextarea = document.getElementById("p-text");
      renderDetachedTabs();
      renderFormattingToolbar();
    });
    frag.appendChild(globalBtn);

    for (const plat of platforms) {
      const entry = state.detached[plat];
      const isDet = Boolean(entry?.detached);
      const btn = el("button", "cr-tab-btn" + (isDet ? " is-detached" : ""), isDet ? `${plat} (Custom)` : plat);
      btn.type = "button";
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", String(activeTab === plat));
      btn.addEventListener("click", () => {
        activeTab = plat;
        renderDetachedTabs();
        renderFormattingToolbar();
      });
      frag.appendChild(btn);
    }

    if (state.post_group_id) {
      const grpBadge = el("span", "cr-group-pill", `Group ${state.post_group_id.slice(0, 10)}`);
      grpBadge.title = "Detached channel posts share this post_group_id";
      frag.appendChild(grpBadge);
    }

    tabBar.replaceChildren(frag);

    if (activeTab === "__global__") {
      panel.hidden = true;
      panel.replaceChildren();
    } else {
      panel.hidden = false;
      renderDetachedChannelPane(panel, activeTab);
    }

    // Mirror detached summary cleanly inside #p-variants-extra so existing caption-options stays informative
    if (variantSlot) {
      const detachedList = platforms.filter((p) => state.detached[p]?.detached);
      if (detachedList.length) {
        variantSlot.hidden = false;
        variantSlot.textContent = `Detached per-channel tabs active for: ${detachedList.join(", ")} (linked by ${ensurePostGroupId()}).`;
      } else {
        variantSlot.hidden = true;
        variantSlot.textContent = "";
      }
    }
  }

  function renderDetachedChannelPane(container, plat) {
    const entry = getDetachedEntry(plat);
    const ch = cc()?.findChannel?.(plat);
    const limit = hooks()?.platformLimit?.(plat) || ch?.maxChars || 2200;
    const isPrimary = plat === (document.getElementById("p-platform")?.value || "");

    const frag = document.createDocumentFragment();
    const head = el("div", "cr-detached-head");
    const titleWrap = el("div");
    titleWrap.append(
      el("strong", "", `${plat} channel tab`),
      el("span", "meta-text", isPrimary ? "Primary channel" : "Cross-posted channel")
    );

    const toggleLabel = el("label", "dc-check cr-detach-toggle");
    const toggle = el("input");
    toggle.type = "checkbox";
    toggle.checked = Boolean(entry.detached);
    toggle.addEventListener("change", () => {
      entry.detached = toggle.checked;
      if (entry.detached) {
        if (!entry.text) entry.text = document.getElementById("p-text")?.value || "";
        if (!entry.date) entry.date = document.getElementById("p-date")?.value || "";
        if (!entry.time) entry.time = document.getElementById("p-time")?.value || "";
        ensurePostGroupId();
      }
      renderDetachedTabs();
      markDraftDirty();
    });
    toggleLabel.append(toggle, el("span", "", "Detach from Global"));
    head.append(titleWrap, toggleLabel);
    frag.appendChild(head);

    if (!entry.detached) {
      frag.appendChild(
        el("p", "hintline", `Attached to Global. Enable "Detach from Global" to customize caption, schedule, or ${plat} options independently.`)
      );
      container.replaceChildren(frag);
      return;
    }

    const body = el("div", "cr-detached-body");

    // Per-channel custom caption
    const capWrap = el("div", "field");
    const capLbl = el("label", "flabel", `${plat} caption`);
    capLbl.htmlFor = "cr-detached-text";
    const ta = el("textarea");
    ta.id = "cr-detached-text";
    ta.rows = 4;
    ta.placeholder = `Write a custom caption for ${plat}`;
    ta.value = entry.text || "";
    const counter = el("span", "meta-text");
    const updateCounter = () => {
      const len = hooks()?.captionLength ? hooks().captionLength(plat, ta.value) : [...ta.value].length;
      counter.textContent = `${len.toLocaleString("en")} / ${limit.toLocaleString("en")} characters`;
      counter.dataset.over = String(len > limit);
    };
    ta.addEventListener("focus", () => {
      activeTextarea = ta;
    });
    ta.addEventListener("input", () => {
      entry.text = ta.value;
      if (isPrimary) {
        const mainTa = document.getElementById("p-text");
        if (mainTa && mainTa.value !== ta.value) {
          mainTa.value = ta.value;
          mainTa.dispatchEvent(new Event("input", { bubbles: true }));
        }
      }
      updateCounter();
      markDraftDirty();
    });
    updateCounter();
    capWrap.append(capLbl, ta, counter);
    body.appendChild(capWrap);

    // Per-channel independent schedule date & time
    const schedRow = el("div", "cr-grid-2");
    const dateField = el("div", "field");
    const dateLbl = el("label", "flabel", `${plat} date`);
    dateLbl.htmlFor = "cr-detached-date";
    const dateInp = el("input");
    dateInp.id = "cr-detached-date";
    dateInp.type = "date";
    dateInp.value = entry.date || "";
    dateInp.addEventListener("change", () => {
      entry.date = dateInp.value;
      if (isPrimary) {
        const mainDate = document.getElementById("p-date");
        if (mainDate) {
          mainDate.value = dateInp.value;
          mainDate.dispatchEvent(new Event("change", { bubbles: true }));
        }
      }
      markDraftDirty();
    });
    dateField.append(dateLbl, dateInp);

    const timeField = el("div", "field");
    const timeLbl = el("label", "flabel", `${plat} time`);
    timeLbl.htmlFor = "cr-detached-time";
    const timeInp = el("input");
    timeInp.id = "cr-detached-time";
    timeInp.type = "time";
    timeInp.step = "60";
    timeInp.value = entry.time || "";
    timeInp.addEventListener("change", () => {
      entry.time = timeInp.value;
      if (isPrimary) {
        const mainTime = document.getElementById("p-time");
        if (mainTime) {
          mainTime.value = timeInp.value;
          mainTime.dispatchEvent(new Event("change", { bubbles: true }));
        }
      }
      markDraftDirty();
    });
    timeField.append(timeLbl, timeInp);
    schedRow.append(dateField, timeField);
    body.appendChild(schedRow);

    // Per-channel platform_meta fields (when schema exists)
    const schemaFields = ch && cc()?.normalizeSchemaFields ? cc().normalizeSchemaFields(ch.platformMetaSchema) : [];
    if (schemaFields.length) {
      const metaBox = el("div", "cr-detached-meta");
      metaBox.appendChild(el("p", "flabel", `${plat} channel metadata`));
      const metaGrid = el("div", "cr-grid-2");
      if (!entry.platform_meta || typeof entry.platform_meta !== "object") entry.platform_meta = {};
      for (const f of schemaFields) {
        const wrap = el("div", "field");
        const fid = `cr-det-meta-${ch.id}-${f.key}`;
        if (f.type === "boolean") {
          const lbl = el("label", "dc-check");
          const inp = el("input");
          inp.type = "checkbox";
          inp.id = fid;
          inp.checked = Boolean(entry.platform_meta[f.key]);
          inp.addEventListener("change", () => {
            if (inp.checked) entry.platform_meta[f.key] = true;
            else delete entry.platform_meta[f.key];
            if (isPrimary) cc()?.setPlatformMeta?.(entry.platform_meta, plat);
            markDraftDirty();
          });
          lbl.append(inp, el("span", "", f.label));
          wrap.appendChild(lbl);
        } else {
          const lbl = el("label", "flabel", f.label);
          lbl.htmlFor = fid;
          const inp = el(f.type === "select" ? "select" : "input");
          inp.id = fid;
          if (f.type === "select" && Array.isArray(f.options)) {
            const defOpt = document.createElement("option");
            defOpt.value = "";
            defOpt.textContent = "Default";
            inp.appendChild(defOpt);
            for (const o of f.options) {
              const opt = document.createElement("option");
              opt.value = String(o);
              opt.textContent = String(o || "Default");
              inp.appendChild(opt);
            }
            inp.value = entry.platform_meta[f.key] != null ? String(entry.platform_meta[f.key]) : "";
          } else {
            inp.type = f.type === "url" ? "url" : f.type === "number" ? "number" : "text";
            if (f.placeholder) inp.placeholder = f.placeholder;
            const cur = entry.platform_meta[f.key];
            inp.value = Array.isArray(cur) ? cur.join(", ") : cur != null ? String(cur) : "";
          }
          const ev = f.type === "select" ? "change" : "input";
          inp.addEventListener(ev, () => {
            const raw = String(inp.value || "").trim();
            if (!raw) {
              delete entry.platform_meta[f.key];
            } else if (f.type === "string_list") {
              entry.platform_meta[f.key] = raw.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 20);
            } else if (f.type === "int_list") {
              entry.platform_meta[f.key] = raw.split(",").map((s) => Number(s.trim())).filter((n) => Number.isInteger(n) && n > 0);
            } else if (f.type === "number") {
              const n = Number(raw);
              if (Number.isFinite(n) && n > 0) entry.platform_meta[f.key] = n;
              else delete entry.platform_meta[f.key];
            } else {
              entry.platform_meta[f.key] = raw;
            }
            if (isPrimary) cc()?.setPlatformMeta?.(entry.platform_meta, plat);
            markDraftDirty();
          });
          wrap.append(lbl, inp);
        }
        metaGrid.appendChild(wrap);
      }
      metaBox.appendChild(metaGrid);
      body.appendChild(metaBox);
    }

    frag.appendChild(body);
    container.replaceChildren(frag);
  }

  // ---------- 3. Multi-Part Thread & Delayed Comment Builder (PZ-050) ----------

  function renderThreadBuilder() {
    const panel = document.getElementById("cr-thread-panel");
    const summary = document.getElementById("cr-thread-summary");
    const body = document.getElementById("cr-thread-body");
    if (!panel || !summary || !body) return;

    const count = state.thread_items.length;
    const delayLabel = state.thread_delay_minutes > 0 ? ` · ${state.thread_delay_minutes}m delay` : "";
    summary.textContent = count > 0
      ? `Thread & delayed replies (${count} follow-up${count === 1 ? "" : "s"}${delayLabel})`
      : "Thread & delayed replies (alt text & follow-up items)";

    const frag = document.createDocumentFragment();

    // Top row: main post alt text + delay selector
    const topGrid = el("div", "cr-grid-2");

    const mainAltField = el("div", "field");
    const mainAltLbl = el("label", "flabel", "Primary media alt text");
    mainAltLbl.htmlFor = "cr-main-alt-text";
    const mainAltInp = el("input");
    mainAltInp.id = "cr-main-alt-text";
    mainAltInp.type = "text";
    mainAltInp.maxLength = 1000;
    mainAltInp.placeholder = "Describe the main post image or video for screen readers";
    mainAltInp.value = state.main_alt_text || "";
    mainAltInp.addEventListener("input", () => {
      state.main_alt_text = mainAltInp.value;
      markDraftDirty();
    });
    mainAltField.append(mainAltLbl, mainAltInp);

    const delayField = el("div", "field");
    const delayLbl = el("label", "flabel", "Delay between thread items");
    delayLbl.htmlFor = "cr-thread-delay";
    const delaySel = el("select");
    delaySel.id = "cr-thread-delay";
    for (const optDef of THREAD_DELAY_OPTIONS) {
      const opt = document.createElement("option");
      opt.value = String(optDef.value);
      opt.textContent = optDef.label;
      delaySel.appendChild(opt);
    }
    delaySel.value = String(state.thread_delay_minutes || 0);
    delaySel.addEventListener("change", () => {
      state.thread_delay_minutes = Math.max(0, Math.min(120, Math.trunc(Number(delaySel.value) || 0)));
      renderThreadBuilder();
      markDraftDirty();
    });
    delayField.append(delayLbl, delaySel);

    topGrid.append(mainAltField, delayField);
    frag.appendChild(topGrid);

    // Thread items list
    const list = el("div", "cr-thread-list");
    const plat = activePlatformName();
    const limit = hooks()?.platformLimit?.(plat) || 2200;

    state.thread_items.forEach((item, idx) => {
      const card = el("div", "cr-thread-item");
      const itemHead = el("div", "cr-thread-item-head");
      itemHead.appendChild(el("span", "cr-thread-idx", `Part ${idx + 2}`));

      const itemActs = el("div", "cr-thread-acts");
      const upBtn = el("button", "ghost small", "Move up");
      upBtn.type = "button";
      upBtn.disabled = idx === 0;
      upBtn.addEventListener("click", () => {
        if (idx <= 0) return;
        const copy = state.thread_items.slice();
        [copy[idx - 1], copy[idx]] = [copy[idx], copy[idx - 1]];
        state.thread_items = copy;
        renderThreadBuilder();
        markDraftDirty();
      });

      const downBtn = el("button", "ghost small", "Move down");
      downBtn.type = "button";
      downBtn.disabled = idx === state.thread_items.length - 1;
      downBtn.addEventListener("click", () => {
        if (idx >= state.thread_items.length - 1) return;
        const copy = state.thread_items.slice();
        [copy[idx], copy[idx + 1]] = [copy[idx + 1], copy[idx]];
        state.thread_items = copy;
        renderThreadBuilder();
        markDraftDirty();
      });

      const delBtn = el("button", "ghost small danger-text", "Remove");
      delBtn.type = "button";
      delBtn.addEventListener("click", () => {
        state.thread_items.splice(idx, 1);
        renderThreadBuilder();
        markDraftDirty();
      });

      itemActs.append(upBtn, downBtn, delBtn);
      itemHead.appendChild(itemActs);
      card.appendChild(itemHead);

      const ta = el("textarea");
      ta.rows = 2;
      ta.placeholder = `Write follow-up reply #${idx + 2}`;
      ta.setAttribute("aria-label", `Thread item ${idx + 2} text`);
      ta.value = item.text || "";
      const counter = el("span", "meta-text");
      const paintCount = () => {
        const len = hooks()?.captionLength ? hooks().captionLength(plat, ta.value) : [...ta.value].length;
        counter.textContent = `${len.toLocaleString("en")} / ${limit.toLocaleString("en")}`;
        counter.dataset.over = String(len > limit);
      };
      ta.addEventListener("focus", () => {
        activeTextarea = ta;
      });
      ta.addEventListener("input", () => {
        item.text = ta.value;
        paintCount();
        markDraftDirty();
      });
      paintCount();
      card.append(ta, counter);

      const mediaAltRow = el("div", "cr-grid-2");
      const mInp = el("input");
      mInp.type = "url";
      mInp.inputMode = "url";
      mInp.placeholder = "Optional media URL (https://...)";
      mInp.setAttribute("aria-label", `Thread item ${idx + 2} media URL`);
      mInp.value = item.media || "";
      mInp.addEventListener("input", () => {
        item.media = mInp.value.trim();
        markDraftDirty();
      });

      const aInp = el("input");
      aInp.type = "text";
      aInp.maxLength = 1000;
      aInp.placeholder = "Alt text for this item's media";
      aInp.setAttribute("aria-label", `Thread item ${idx + 2} alt text`);
      aInp.value = item.alt_text || "";
      aInp.addEventListener("input", () => {
        item.alt_text = aInp.value;
        markDraftDirty();
      });

      mediaAltRow.append(mInp, aInp);
      card.appendChild(mediaAltRow);
      list.appendChild(card);
    });

    frag.appendChild(list);

    const foot = el("div", "row cr-thread-foot");
    const addBtn = el("button", "ghost small", "+ Add thread item");
    addBtn.type = "button";
    addBtn.disabled = state.thread_items.length >= 25;
    addBtn.addEventListener("click", () => {
      if (state.thread_items.length >= 25) {
        notify("Threads support up to 25 follow-up items.");
        return;
      }
      state.thread_items.push({ text: "", media: "", alt_text: "" });
      panel.open = true;
      renderThreadBuilder();
      markDraftDirty();
      const allAreas = body.querySelectorAll("textarea");
      allAreas[allAreas.length - 1]?.focus();
    });
    const limitNote = el("span", "meta-text", `${state.thread_items.length} / 25 follow-up items`);
    foot.append(addBtn, limitNote);
    frag.appendChild(foot);

    body.replaceChildren(frag);
  }

  // ---------- 4. Server-Synced Data Loaders (Channel Sets, Signatures, Tags, Streak) ----------

  function normalizeChannelSet(raw) {
    if (!raw || typeof raw !== "object") return null;
    const name = cleanStr(raw.name, 80);
    if (!name) return null;
    const rawChannels = Array.isArray(raw.channels)
      ? raw.channels
      : typeof raw.channels === "string"
        ? (() => { try { return JSON.parse(raw.channels); } catch { return []; } })()
        : [];
    const channels = rawChannels
      .map((c) => {
        if (typeof c === "string") return hooks()?.resolvePlatform?.(c) || c;
        if (c && typeof c === "object") return hooks()?.resolvePlatform?.(c.platform || c.id || c.name) || c.platform || "";
        return "";
      })
      .filter(Boolean);
    return {
      id: String(raw.id || genId("cset_")),
      name,
      description: cleanStr(raw.description || "", 240),
      channels: [...new Set(channels)],
    };
  }

  function normalizeSignature(raw) {
    if (!raw || typeof raw !== "object") return null;
    const name = cleanStr(raw.name, 80);
    const content = cleanStr(raw.content ?? raw.body ?? "", 2000);
    if (!name || !content) return null;
    return {
      id: String(raw.id || genId("sig_")),
      name,
      content,
      auto_add: Boolean(raw.auto_add),
      is_default: Boolean(raw.is_default),
    };
  }

  function normalizeTag(raw) {
    if (!raw || typeof raw !== "object") return null;
    const name = cleanStr(raw.name, 60);
    if (!name) return null;
    const colorKey = colorKeyFromHex(raw.color);
    return {
      id: String(raw.id || genId("tag_")),
      name,
      color: hexFromColorKey(colorKey),
      colorKey,
    };
  }

  function setParityBusy(busy) {
    const strip = document.getElementById("composer-parity-strip");
    if (!strip) return;
    if (busy) strip.setAttribute("aria-busy", "true");
    else strip.removeAttribute("aria-busy");
  }

  function setParityError(msg) {
    const strip = document.getElementById("composer-parity-strip");
    if (!strip) return;
    let box = strip.querySelector("#composer-parity-alert");
    const text = String(msg || "").trim();
    if (!text) {
      box?.remove();
      return;
    }
    if (!box) {
      box = el("p", "mod-notice", text);
      box.id = "composer-parity-alert";
      box.setAttribute("role", "alert");
      strip.prepend(box);
    } else {
      box.textContent = text;
    }
  }

  async function loadChannelSets() {
    setParityBusy(true);
    setParityError("");
    try {
      if (isSignedIn() && hooks()?.beFetch) {
        try {
          const res = await hooks().beFetch("/api/channel-sets" + wsQuery());
          const rows = Array.isArray(res?.channel_sets) ? res.channel_sets : [];
          channelSets = rows.map(normalizeChannelSet).filter(Boolean);
          renderParityStrip();
          return channelSets;
        } catch {
          setParityError("Using local channel sets while the workspace server is unreachable.");
        }
      }
      const local = safeLocalRead(LOCAL_KEYS.channelSets, []);
      channelSets = (Array.isArray(local) ? local : []).map(normalizeChannelSet).filter(Boolean);
      renderParityStrip();
      return channelSets;
    } finally {
      setParityBusy(false);
    }
  }

  async function loadSignatures() {
    if (isSignedIn() && hooks()?.beFetch) {
      try {
        const res = await hooks().beFetch("/api/signatures" + wsQuery());
        const rows = Array.isArray(res?.signatures) ? res.signatures : [];
        signatures = rows.map(normalizeSignature).filter(Boolean);
        renderParityStrip();
        return signatures;
      } catch {
        // Fallback below
      }
    }
    const local = safeLocalRead(LOCAL_KEYS.signatures, []);
    signatures = (Array.isArray(local) ? local : []).map(normalizeSignature).filter(Boolean);
    renderParityStrip();
    return signatures;
  }

  async function loadTags() {
    if (isSignedIn() && hooks()?.beFetch) {
      try {
        const res = await hooks().beFetch("/api/tags" + wsQuery());
        const rows = Array.isArray(res?.tags) ? res.tags : [];
        tags = rows.map(normalizeTag).filter(Boolean);
        renderParityStrip();
        return tags;
      } catch {
        // Fallback below
      }
    }
    const local = safeLocalRead(LOCAL_KEYS.tags, []);
    tags = (Array.isArray(local) ? local : []).map(normalizeTag).filter(Boolean);
    renderParityStrip();
    return tags;
  }

  function computeLocalStreak() {
    const list = hooks()?.getPosts?.() || [];
    const today = hooks()?.karachiDate?.() || new Date().toISOString().slice(0, 10);
    const postedDates = new Set(
      list
        .filter((p) => p && (p.status === "posted" || p.status === "ready") && p.date)
        .map((p) => p.date)
    );
    const addDays = hooks()?.addDaysISO || ((ds, n) => {
      const d = new Date(ds + "T12:00:00Z");
      d.setUTCDate(d.getUTCDate() + n);
      return d.toISOString().slice(0, 10);
    });
    const yesterday = addDays(today, -1);
    let current = 0;
    let cursor = postedDates.has(today) ? today : postedDates.has(yesterday) ? yesterday : "";
    while (cursor && postedDates.has(cursor)) {
      current++;
      cursor = addDays(cursor, -1);
    }
    const sorted = [...postedDates].sort();
    let longest = 0;
    let run = 0;
    let prev = "";
    for (const ds of sorted) {
      run = prev && addDays(prev, 1) === ds ? run + 1 : 1;
      if (run > longest) longest = run;
      prev = ds;
    }
    return {
      current_streak: current,
      longest_streak: longest,
      total_posted: list.filter((p) => p && p.status === "posted").length,
      posted_today: postedDates.has(today),
      source: "local",
    };
  }

  async function loadStreak() {
    if (isSignedIn() && hooks()?.beFetch) {
      try {
        const tz = document.getElementById("p-tz")?.value || "Asia/Karachi";
        const ws = activeWorkspaceId();
        const qs = new URLSearchParams();
        if (ws) qs.set("workspace_id", String(ws));
        if (tz) qs.set("timezone", tz);
        const res = await hooks().beFetch("/api/posts/streak?" + qs.toString());
        if (res && res.ok) {
          streakInfo = {
            current_streak: Number(res.current_streak) || 0,
            longest_streak: Number(res.longest_streak) || 0,
            total_posted: Number(res.total_posted) || 0,
            posted_today: Boolean(res.posted_today),
            last_posted_date: res.last_posted_date || "",
            source: "server",
          };
          renderStreakPill();
          return streakInfo;
        }
      } catch {
        // Fallback below
      }
    }
    streakInfo = computeLocalStreak();
    renderStreakPill();
    return streakInfo;
  }

  function renderStreakPill() {
    const info = streakInfo || computeLocalStreak();
    const pill = document.getElementById("cr-streak-pill");
    if (pill) {
      const days = info.current_streak || 0;
      const best = info.longest_streak || 0;
      const label = days > 0
        ? `Streak: ${days}d${best > days ? ` · Best ${best}d` : ""}`
        : `Streak: 0d${best > 0 ? ` · Best ${best}d` : ""}`;
      pill.textContent = label + (info.source === "server" ? " · Synced" : " · Local");
      pill.dataset.streakState = days > 0 ? "active" : "idle";
      pill.title = info.source === "server"
        ? `Server-synced posting streak (${info.total_posted} published total)`
        : "Local browser posting streak";
    }
    // Also mirror synced indicator on Dashboard streak card if present
    const dashCard = document.getElementById("overview-streak-card");
    if (dashCard && info.source === "server") {
      let badge = document.getElementById("cr-dash-streak-sync");
      if (!badge) {
        badge = el("span", "cr-streak-pill");
        badge.id = "cr-dash-streak-sync";
        const head = dashCard.querySelector(".workspace-surface-head");
        if (head) head.appendChild(badge);
      }
      badge.textContent = `Server streak: ${info.current_streak}d (Best ${info.longest_streak}d)`;
      badge.dataset.streakState = info.current_streak > 0 ? "active" : "idle";
    }
  }

  // ---------- 5. Compose Parity Strip (Channel Sets, Signatures, Tags, Client Group, Repeat 1-30d, Slots) ----------

  function applyChannelSet(setObj) {
    if (!setObj || !Array.isArray(setObj.channels) || !setObj.channels.length) return;
    const platSel = document.getElementById("p-platform");
    const valid = setObj.channels.filter((name) =>
      platSel ? [...platSel.options].some((o) => o.value === name) : true
    );
    if (!valid.length) {
      notify("None of the channels in this set are available.");
      return;
    }
    if (platSel) {
      platSel.value = valid[0];
      platSel.dispatchEvent(new Event("change", { bubbles: true }));
    }
    const rest = valid.slice(1);
    if (typeof window.__setCrossSelection === "function") {
      const existingRecips = typeof window.__crossRecipients === "function" ? window.__crossRecipients() : {};
      window.__setCrossSelection(rest, existingRecips);
    }
    renderDetachedTabs();
    markDraftDirty();
    notify(`Applied channel set "${setObj.name}" (${valid.length} channel${valid.length === 1 ? "" : "s"}).`);
  }

  function insertSignatureById(sigId) {
    const sig = signatures.find((s) => s.id === sigId);
    if (!sig) return;
    const ta = targetTextarea();
    if (!ta) return;
    const cur = ta.value.trimEnd();
    if (cur.endsWith(sig.content)) {
      notify("Signature is already at the end of this caption.");
      return;
    }
    ta.value = cur ? `${cur}\n\n${sig.content}` : sig.content;
    ta.dispatchEvent(new Event("input", { bubbles: true }));
    state.signature_id = sig.id;
    markDraftDirty();
    notify(`Inserted signature "${sig.name}".`);
  }

  async function findNextOpenSlot() {
    const plat = document.getElementById("p-platform")?.value || "Instagram";
    const account = document.getElementById("p-account")?.value || "";
    const tz = document.getElementById("p-tz")?.value || "Asia/Karachi";
    const slug = cc()?.resolveSlug?.(plat) || plat.toLowerCase();
    const channelKey = account ? `${slug}:${account}` : slug;

    if (isSignedIn() && hooks()?.beFetch) {
      try {
        const ws = activeWorkspaceId();
        const res = await hooks().beFetch("/api/slots/find-next", {
          method: "POST",
          body: JSON.stringify({
            ...(ws ? { workspace_id: ws } : {}),
            channel_key: channelKey,
            platform: plat,
            account,
            timezone: tz,
            lookahead_days: 30,
          }),
        });
        if (res && res.ok && res.found && res.date && res.time) {
          const dateEl = document.getElementById("p-date");
          const timeEl = document.getElementById("p-time");
          if (dateEl) dateEl.value = res.date;
          if (timeEl) timeEl.value = res.time;
          hooks()?.clearChangedComposerFieldError?.("p-date", "p-time");
          hooks()?.paintTzHint?.();
          hooks()?.renderPreview?.();
          hooks()?.paintComposerReview?.();
          hooks()?.saveComposerDraft?.();
          notify(`Next open slot selected: ${res.date} ${res.time} (${res.timezone || tz}).`);
          return;
        }
      } catch {
        // Fall through to existing local slot finder
      }
    }
    const existingBtn = document.getElementById("queue-slot-btn");
    if (existingBtn) {
      existingBtn.click();
      return;
    }
    notify("Choose a date and time or configure channel time slots.");
  }

  function renderParityStrip() {
    const strip = document.getElementById("cr-parity-strip");
    if (!strip) return;

    const frag = document.createDocumentFragment();

    // Header row with Streak Pill + Quick Slot & Manager actions
    const topBar = el("div", "cr-strip-top");
    const titleWrap = el("div", "cr-strip-titlewrap");
    titleWrap.appendChild(el("span", "cr-strip-title", "Channel sets, signatures, tags & slots"));
    const streakPill = el("span", "cr-streak-pill", "Streak: 0d");
    streakPill.id = "cr-streak-pill";
    titleWrap.appendChild(streakPill);

    const topActs = el("div", "cr-strip-acts");
    const nextSlotBtn = el("button", "ghost small", "Next open slot");
    nextSlotBtn.type = "button";
    nextSlotBtn.id = "cr-next-slot-btn";
    nextSlotBtn.addEventListener("click", () => void findNextOpenSlot());

    const slotsBtn = el("button", "ghost small", "Channel slots");
    slotsBtn.type = "button";
    slotsBtn.addEventListener("click", () => openChannelSlotsModal(slotsBtn));

    topActs.append(nextSlotBtn, slotsBtn);
    topBar.append(titleWrap, topActs);
    frag.appendChild(topBar);

    // Controls grid
    const grid = el("div", "cr-strip-grid");

    // 1) Channel Set picker
    const setField = el("div", "cr-mini-field");
    const setHead = el("div", "cr-mini-head");
    const setLbl = el("label", "flabel", "Channel set");
    setLbl.htmlFor = "cr-channel-set-sel";
    const setMgrBtn = el("button", "plain cr-mini-link", "Manage");
    setMgrBtn.type = "button";
    setMgrBtn.addEventListener("click", () => openChannelSetsModal(setMgrBtn));
    setHead.append(setLbl, setMgrBtn);
    const setSel = el("select");
    setSel.id = "cr-channel-set-sel";
    setSel.appendChild(new Option(channelSets.length ? "Apply a channel set..." : "No sets yet", ""));
    for (const s of channelSets) {
      setSel.appendChild(new Option(`${s.name} (${s.channels.length})`, s.id));
    }
    setSel.addEventListener("change", () => {
      const hit = channelSets.find((s) => s.id === setSel.value);
      if (hit) applyChannelSet(hit);
      setSel.value = "";
    });
    setField.append(setHead, setSel);
    grid.appendChild(setField);

    // 2) Synced Signature picker
    const sigField = el("div", "cr-mini-field");
    const sigHead = el("div", "cr-mini-head");
    const sigLbl = el("label", "flabel", "Signature");
    sigLbl.htmlFor = "cr-signature-sel";
    const sigMgrBtn = el("button", "plain cr-mini-link", "Manage");
    sigMgrBtn.type = "button";
    sigMgrBtn.addEventListener("click", () => openSignaturesModal(sigMgrBtn));
    sigHead.append(sigLbl, sigMgrBtn);
    const sigRow = el("div", "cr-inline-combo");
    const sigSel = el("select");
    sigSel.id = "cr-signature-sel";
    sigSel.appendChild(new Option("None", ""));
    for (const sig of signatures) {
      sigSel.appendChild(new Option(sig.name + (sig.is_default ? " (Default)" : ""), sig.id));
    }
    sigSel.value = state.signature_id || "";
    sigSel.addEventListener("change", () => {
      state.signature_id = sigSel.value || "";
      markDraftDirty();
    });
    const sigInsertBtn = el("button", "ghost small", "Insert");
    sigInsertBtn.type = "button";
    sigInsertBtn.disabled = !signatures.length;
    sigInsertBtn.addEventListener("click", () => {
      const chosen = sigSel.value || signatures.find((s) => s.is_default)?.id || signatures[0]?.id;
      if (chosen) insertSignatureById(chosen);
    });
    sigRow.append(sigSel, sigInsertBtn);
    sigField.append(sigHead, sigRow);
    grid.appendChild(sigField);

    // 3) Recurring Interval (1-30d, PZ-052)
    const repField = el("div", "cr-mini-field");
    const repLbl = el("label", "flabel", "Auto-repeat every (1–30d)");
    repLbl.htmlFor = "cr-repeat-days";
    const repRow = el("div", "cr-inline-combo");
    const repInp = el("input");
    repInp.id = "cr-repeat-days";
    repInp.type = "number";
    repInp.min = "0";
    repInp.max = "30";
    repInp.step = "1";
    repInp.inputMode = "numeric";
    repInp.placeholder = "Off (0)";
    repInp.value = state.repeat_every_days > 0 ? String(state.repeat_every_days) : "";
    repInp.addEventListener("input", () => {
      const raw = repInp.value.trim();
      if (!raw) {
        state.repeat_every_days = 0;
      } else {
        const n = Math.trunc(Number(raw));
        state.repeat_every_days = Number.isFinite(n) && n >= 1 && n <= 30 ? n : 0;
      }
      markDraftDirty();
    });
    const repPresets = el("select");
    repPresets.setAttribute("aria-label", "Repeat interval presets");
    for (const [val, lbl] of [["0", "Off"], ["1", "Daily (1d)"], ["3", "Every 3d"], ["7", "Weekly (7d)"], ["14", "Biweekly (14d)"], ["30", "Monthly (30d)"]]) {
      repPresets.appendChild(new Option(lbl, val));
    }
    repPresets.value = ["0", "1", "3", "7", "14", "30"].includes(String(state.repeat_every_days))
      ? String(state.repeat_every_days)
      : "0";
    repPresets.addEventListener("change", () => {
      const n = Number(repPresets.value) || 0;
      state.repeat_every_days = n;
      repInp.value = n > 0 ? String(n) : "";
      markDraftDirty();
    });
    repRow.append(repInp, repPresets);
    repField.append(repLbl, repRow);
    grid.appendChild(repField);

    // 4) Agency Client Group assignment (customer_id)
    const customers = autoUi()?.getCustomers?.() || [];
    const custField = el("div", "cr-mini-field");
    const custLbl = el("label", "flabel", "Client group");
    custLbl.htmlFor = "cr-customer-sel";
    const custSel = el("select");
    custSel.id = "cr-customer-sel";
    custSel.appendChild(new Option("None", ""));
    for (const c of customers) {
      custSel.appendChild(new Option(c.name, String(c.id)));
    }
    if (state.customer_id && !customers.some((c) => String(c.id) === String(state.customer_id))) {
      custSel.appendChild(new Option(`Client #${state.customer_id}`, String(state.customer_id)));
    }
    custSel.value = state.customer_id || "";
    custSel.addEventListener("change", () => {
      state.customer_id = custSel.value || "";
      markDraftDirty();
    });
    custField.append(custLbl, custSel);
    grid.appendChild(custField);

    frag.appendChild(grid);

    // 5) Color Tags row (PZ-062)
    const tagsRow = el("div", "cr-tags-bar");
    const tagsLabel = el("span", "flabel", "Tags");
    const tagsChips = el("div", "chips cr-tag-chips");
    tagsChips.setAttribute("role", "group");
    tagsChips.setAttribute("aria-label", "Post color tags");

    for (const tag of tags) {
      const active = state.tag_ids.includes(tag.id);
      const chip = el("button", "chipbtn cr-tag-chip", tag.name);
      chip.type = "button";
      chip.dataset.tagColor = tag.colorKey || colorKeyFromHex(tag.color);
      chip.setAttribute("aria-pressed", String(active));
      chip.addEventListener("click", () => {
        if (state.tag_ids.includes(tag.id)) {
          state.tag_ids = state.tag_ids.filter((id) => id !== tag.id);
        } else {
          state.tag_ids = [...state.tag_ids, tag.id].slice(0, 25);
        }
        renderParityStrip();
        markDraftDirty();
      });
      tagsChips.appendChild(chip);
    }

    const manageTagsBtn = el("button", "ghost small", tags.length ? "+ Manage tags" : "+ Add tag");
    manageTagsBtn.type = "button";
    manageTagsBtn.addEventListener("click", () => openTagsModal(manageTagsBtn));
    tagsChips.appendChild(manageTagsBtn);

    tagsRow.append(tagsLabel, tagsChips);
    frag.appendChild(tagsRow);

    strip.replaceChildren(frag);
    renderStreakPill();
  }

  // ---------- CRUD Modals (Channel Sets, Signatures, Tags, Channel Time Slots) ----------

  function openChannelSetsModal(opener) {
    openModal(
      "Channel sets",
      "Group channels you post to together and apply them in Compose with one click.",
      (body) => {
        const listEl = el("div", "list cr-modal-list");
        const errEl = el("p", "field-error");
        errEl.setAttribute("role", "alert");

        const paintList = () => {
          const frag = document.createDocumentFragment();
          if (!channelSets.length) {
            frag.appendChild(el("p", "meta-text", "No channel sets saved yet."));
          } else {
            for (const setObj of channelSets) {
              const row = el("div", "item");
              const main = el("div", "main");
              main.append(
                el("div", "title", setObj.name),
                el("div", "desc", setObj.channels.join(", ") || "No channels")
              );
              const acts = el("div", "acts");
              const useBtn = el("button", "ghost small", "Apply");
              useBtn.type = "button";
              useBtn.addEventListener("click", () => {
                applyChannelSet(setObj);
                closeModal();
              });
              const delBtn = el("button", "ghost small danger-text", "Delete");
              delBtn.type = "button";
              delBtn.addEventListener("click", async () => {
                delBtn.disabled = true;
                try {
                  if (isSignedIn() && hooks()?.beFetch) {
                    await hooks().beFetch("/api/channel-sets/" + encodeURIComponent(setObj.id), { method: "DELETE" });
                  }
                  channelSets = channelSets.filter((s) => s.id !== setObj.id);
                  safeLocalWrite(LOCAL_KEYS.channelSets, channelSets);
                  paintList();
                  renderParityStrip();
                  notify(`Deleted channel set "${setObj.name}".`);
                } catch (err) {
                  errEl.textContent = err?.message || "Could not delete channel set.";
                } finally {
                  if (delBtn.isConnected) delBtn.disabled = false;
                }
              });
              acts.append(useBtn, delBtn);
              row.append(main, acts);
              frag.appendChild(row);
            }
          }
          listEl.replaceChildren(frag);
        };

        const form = el("form", "cr-modal-form");
        form.noValidate = true;
        const nameField = el("div", "field");
        const nameLbl = el("label", "flabel", "Set name");
        nameLbl.htmlFor = "cr-cset-name";
        const nameInp = el("input");
        nameInp.id = "cr-cset-name";
        nameInp.maxLength = 80;
        nameInp.placeholder = "e.g. Launch Blast or Dev Blog";
        nameField.append(nameLbl, nameInp);

        const pickerWrap = el("fieldset", "cr-check-grid");
        const leg = el("legend", "flabel", "Select channels");
        pickerWrap.appendChild(leg);
        const allPlats = hooks()?.getPlatforms?.() || [];
        const boxes = [];
        for (const p of allPlats) {
          if (p.name === "WhatsApp Business") continue;
          const lbl = el("label", "dc-check");
          const cb = el("input");
          cb.type = "checkbox";
          cb.value = p.name;
          lbl.append(cb, el("span", "", p.name));
          pickerWrap.appendChild(lbl);
          boxes.push(cb);
        }

        const saveBtn = el("button", "btn small", "Create channel set");
        saveBtn.type = "submit";
        form.addEventListener("submit", async (e) => {
          e.preventDefault();
          errEl.textContent = "";
          const name = cleanStr(nameInp.value, 80);
          const chosen = boxes.filter((b) => b.checked).map((b) => b.value);
          if (!name) {
            errEl.textContent = "Enter a name for the channel set.";
            nameInp.focus();
            return;
          }
          if (!chosen.length) {
            errEl.textContent = "Choose at least one channel.";
            return;
          }
          saveBtn.disabled = true;
          try {
            let created;
            if (isSignedIn() && hooks()?.beFetch) {
              const ws = activeWorkspaceId();
              const res = await hooks().beFetch("/api/channel-sets", {
                method: "POST",
                body: JSON.stringify({ ...(ws ? { workspace_id: ws } : {}), name, channels: chosen }),
              });
              created = normalizeChannelSet(res?.channel_set || { name, channels: chosen });
            } else {
              created = normalizeChannelSet({ id: genId("cset_"), name, channels: chosen });
            }
            if (created) {
              channelSets = [...channelSets, created];
              safeLocalWrite(LOCAL_KEYS.channelSets, channelSets);
              nameInp.value = "";
              boxes.forEach((b) => { b.checked = false; });
              paintList();
              renderParityStrip();
              notify(`Saved channel set "${created.name}".`);
            }
          } catch (err) {
            errEl.textContent = err?.message || "Could not save channel set.";
          } finally {
            saveBtn.disabled = false;
          }
        });

        form.append(nameField, pickerWrap, errEl, saveBtn);
        paintList();
        body.append(listEl, form);
      },
      opener
    );
  }

  function openSignaturesModal(opener) {
    openModal(
      "Synced signatures",
      "Save reusable footers or CTAs synced to your workspace (or stored locally offline).",
      (body) => {
        const listEl = el("div", "list cr-modal-list");
        const errEl = el("p", "field-error");
        errEl.setAttribute("role", "alert");

        const paintList = () => {
          const frag = document.createDocumentFragment();
          if (!signatures.length) {
            frag.appendChild(el("p", "meta-text", "No signatures saved yet."));
          } else {
            for (const sig of signatures) {
              const row = el("div", "item");
              const main = el("div", "main");
              const title = el("div", "title", sig.name + (sig.is_default ? " · Default" : ""));
              const desc = el("div", "desc", sig.content);
              main.append(title, desc);
              const acts = el("div", "acts");
              const insBtn = el("button", "ghost small", "Insert");
              insBtn.type = "button";
              insBtn.addEventListener("click", () => {
                insertSignatureById(sig.id);
                closeModal();
              });
              const delBtn = el("button", "ghost small danger-text", "Delete");
              delBtn.type = "button";
              delBtn.addEventListener("click", async () => {
                delBtn.disabled = true;
                try {
                  if (isSignedIn() && hooks()?.beFetch) {
                    await hooks().beFetch("/api/signatures/" + encodeURIComponent(sig.id), { method: "DELETE" });
                  }
                  signatures = signatures.filter((s) => s.id !== sig.id);
                  if (state.signature_id === sig.id) state.signature_id = "";
                  safeLocalWrite(
                    LOCAL_KEYS.signatures,
                    signatures.map((s) => ({ ...s, body: s.content }))
                  );
                  paintList();
                  renderParityStrip();
                  notify(`Deleted signature "${sig.name}".`);
                } catch (err) {
                  errEl.textContent = err?.message || "Could not delete signature.";
                } finally {
                  if (delBtn.isConnected) delBtn.disabled = false;
                }
              });
              acts.append(insBtn, delBtn);
              row.append(main, acts);
              frag.appendChild(row);
            }
          }
          listEl.replaceChildren(frag);
        };

        const form = el("form", "cr-modal-form");
        form.noValidate = true;
        const nameField = el("div", "field");
        const nameLbl = el("label", "flabel", "Signature name");
        nameLbl.htmlFor = "cr-sig-name";
        const nameInp = el("input");
        nameInp.id = "cr-sig-name";
        nameInp.maxLength = 80;
        nameInp.placeholder = "Newsletter footer or agency CTA";
        nameField.append(nameLbl, nameInp);

        const contentField = el("div", "field");
        const contentLbl = el("label", "flabel", "Signature text");
        contentLbl.htmlFor = "cr-sig-content";
        const contentTa = el("textarea");
        contentTa.id = "cr-sig-content";
        contentTa.rows = 3;
        contentTa.maxLength = 2000;
        contentTa.placeholder = "Subscribe at https://example.com";
        contentField.append(contentLbl, contentTa);

        const autoLbl = el("label", "dc-check");
        const autoCb = el("input");
        autoCb.type = "checkbox";
        autoLbl.append(autoCb, el("span", "", "Auto-append to new posts"));

        const saveBtn = el("button", "btn small", "Save signature");
        saveBtn.type = "submit";
        form.addEventListener("submit", async (e) => {
          e.preventDefault();
          errEl.textContent = "";
          const name = cleanStr(nameInp.value, 80);
          const content = cleanStr(contentTa.value, 2000);
          if (!name || !content) {
            errEl.textContent = "Enter both a signature name and text.";
            return;
          }
          saveBtn.disabled = true;
          try {
            let created;
            if (isSignedIn() && hooks()?.beFetch) {
              const ws = activeWorkspaceId();
              const res = await hooks().beFetch("/api/signatures", {
                method: "POST",
                body: JSON.stringify({
                  ...(ws ? { workspace_id: ws } : {}),
                  name,
                  content,
                  auto_add: autoCb.checked,
                  is_default: autoCb.checked,
                }),
              });
              created = normalizeSignature(res?.signature || { name, content, auto_add: autoCb.checked, is_default: autoCb.checked });
            } else {
              created = normalizeSignature({ id: genId("sig_"), name, content, auto_add: autoCb.checked, is_default: autoCb.checked });
            }
            if (created) {
              signatures = [...signatures, created];
              safeLocalWrite(
                LOCAL_KEYS.signatures,
                signatures.map((s) => ({ ...s, body: s.content }))
              );
              nameInp.value = "";
              contentTa.value = "";
              autoCb.checked = false;
              paintList();
              renderParityStrip();
              notify(`Saved signature "${created.name}".`);
            }
          } catch (err) {
            errEl.textContent = err?.message || "Could not save signature.";
          } finally {
            saveBtn.disabled = false;
          }
        });

        form.append(nameField, contentField, autoLbl, errEl, saveBtn);
        paintList();
        body.append(listEl, form);
      },
      opener
    );
  }

  function openTagsModal(opener) {
    openModal(
      "Color tags",
      "Organize posts by campaign, pillar, or client topic.",
      (body) => {
        const listEl = el("div", "list cr-modal-list");
        const errEl = el("p", "field-error");
        errEl.setAttribute("role", "alert");

        const paintList = () => {
          const frag = document.createDocumentFragment();
          if (!tags.length) {
            frag.appendChild(el("p", "meta-text", "No tags created yet."));
          } else {
            for (const tag of tags) {
              const row = el("div", "item");
              const main = el("div", "main");
              const chip = el("span", "cr-tag-pill", tag.name);
              chip.dataset.tagColor = tag.colorKey || colorKeyFromHex(tag.color);
              main.appendChild(chip);
              const acts = el("div", "acts");
              const delBtn = el("button", "ghost small danger-text", "Delete");
              delBtn.type = "button";
              delBtn.addEventListener("click", async () => {
                delBtn.disabled = true;
                try {
                  if (isSignedIn() && hooks()?.beFetch) {
                    await hooks().beFetch("/api/tags/" + encodeURIComponent(tag.id), { method: "DELETE" });
                  }
                  tags = tags.filter((t) => t.id !== tag.id);
                  state.tag_ids = state.tag_ids.filter((id) => id !== tag.id);
                  safeLocalWrite(LOCAL_KEYS.tags, tags);
                  paintList();
                  renderParityStrip();
                  notify(`Deleted tag "${tag.name}".`);
                } catch (err) {
                  errEl.textContent = err?.message || "Could not delete tag.";
                } finally {
                  if (delBtn.isConnected) delBtn.disabled = false;
                }
              });
              acts.appendChild(delBtn);
              row.append(main, acts);
              frag.appendChild(row);
            }
          }
          listEl.replaceChildren(frag);
        };

        const form = el("form", "cr-modal-form");
        form.noValidate = true;
        const row = el("div", "cr-grid-2");
        const nameField = el("div", "field");
        const nameLbl = el("label", "flabel", "Tag name");
        nameLbl.htmlFor = "cr-tag-name";
        const nameInp = el("input");
        nameInp.id = "cr-tag-name";
        nameInp.maxLength = 60;
        nameInp.placeholder = "e.g. Launch, Evergreen, Promo";
        nameField.append(nameLbl, nameInp);

        const colField = el("div", "field");
        const colLbl = el("label", "flabel", "Color");
        colLbl.htmlFor = "cr-tag-color";
        const colSel = el("select");
        colSel.id = "cr-tag-color";
        for (const p of TAG_PALETTE) {
          colSel.appendChild(new Option(p.label, p.key));
        }
        colField.append(colLbl, colSel);
        row.append(nameField, colField);

        const saveBtn = el("button", "btn small", "Create tag");
        saveBtn.type = "submit";
        form.addEventListener("submit", async (e) => {
          e.preventDefault();
          errEl.textContent = "";
          const name = cleanStr(nameInp.value, 60);
          const colorHex = hexFromColorKey(colSel.value);
          if (!name) {
            errEl.textContent = "Enter a tag name.";
            nameInp.focus();
            return;
          }
          saveBtn.disabled = true;
          try {
            let created;
            if (isSignedIn() && hooks()?.beFetch) {
              const ws = activeWorkspaceId();
              const res = await hooks().beFetch("/api/tags", {
                method: "POST",
                body: JSON.stringify({ ...(ws ? { workspace_id: ws } : {}), name, color: colorHex }),
              });
              created = normalizeTag(res?.tag || { name, color: colorHex });
            } else {
              created = normalizeTag({ id: genId("tag_"), name, color: colorHex });
            }
            if (created) {
              tags = [...tags, created];
              safeLocalWrite(LOCAL_KEYS.tags, tags);
              nameInp.value = "";
              paintList();
              renderParityStrip();
              notify(`Created tag "${created.name}".`);
            }
          } catch (err) {
            errEl.textContent = err?.message || "Could not create tag.";
          } finally {
            saveBtn.disabled = false;
          }
        });

        form.append(row, errEl, saveBtn);
        paintList();
        body.append(listEl, form);
      },
      opener
    );
  }

  function openChannelSlotsModal(opener) {
    const plat = document.getElementById("p-platform")?.value || "Instagram";
    const account = document.getElementById("p-account")?.value || "";
    const tz = document.getElementById("p-tz")?.value || "Asia/Karachi";
    const slug = cc()?.resolveSlug?.(plat) || plat.toLowerCase();
    const channelKey = account ? `${slug}:${account}` : slug;

    openModal(
      `Time slots — ${plat}`,
      `Configure reusable posting times for ${account || plat} (${tz}).`,
      (body) => {
        const statusEl = el("p", "meta-text", "Loading slots...");
        const errEl = el("p", "field-error");
        errEl.setAttribute("role", "alert");

        const form = el("form", "cr-modal-form");
        form.noValidate = true;

        const timesField = el("div", "field");
        const timesLbl = el("label", "flabel", "Daily times (24-hour HH:MM, comma-separated)");
        timesLbl.htmlFor = "cr-slot-times";
        const timesInp = el("input");
        timesInp.id = "cr-slot-times";
        timesInp.placeholder = "09:00, 13:00, 19:00";
        timesField.append(timesLbl, timesInp);

        const daysField = el("fieldset", "cr-days-row");
        daysField.appendChild(el("legend", "flabel", "Active days"));
        const dayChecks = WEEKDAY_LABELS.map(({ day, short }) => {
          const lbl = el("label", "dc-check");
          const cb = el("input");
          cb.type = "checkbox";
          cb.value = String(day);
          cb.checked = true;
          lbl.append(cb, el("span", "", short));
          daysField.appendChild(lbl);
          return { day, cb };
        });

        const saveBtn = el("button", "btn small", "Save channel slots");
        saveBtn.type = "submit";
        form.append(statusEl, timesField, daysField, errEl, saveBtn);
        body.appendChild(form);

        const populateSlots = (slotsArr) => {
          const valid = (Array.isArray(slotsArr) ? slotsArr : []).filter((s) => s && s.enabled !== 0 && s.enabled !== false);
          if (!valid.length) {
            timesInp.value = "09:00, 13:00, 19:00";
            statusEl.textContent = "No custom slots saved yet. Showing suggested defaults.";
            return;
          }
          const uniqueTimes = [...new Set(valid.map((s) => String(s.time_hhmm || "").trim()).filter(Boolean))].sort();
          timesInp.value = uniqueTimes.join(", ");
          const activeDays = new Set(valid.map((s) => s.day_of_week).filter((d) => d !== null && d !== undefined));
          if (activeDays.size) {
            dayChecks.forEach(({ day, cb }) => { cb.checked = activeDays.has(day); });
          }
          statusEl.textContent = `Loaded ${valid.length} slot rule${valid.length === 1 ? "" : "s"}.`;
        };

        (async () => {
          if (isSignedIn() && hooks()?.beFetch) {
            try {
              const res = await hooks().beFetch(
                "/api/channel-slots/" + encodeURIComponent(channelKey) + wsQuery()
              );
              populateSlots(res?.slots || []);
              return;
            } catch {
              // Fallback below
            }
          }
          const allLocal = safeLocalRead(LOCAL_KEYS.channelSlots, {});
          populateSlots(allLocal[channelKey] || []);
        })();

        form.addEventListener("submit", async (e) => {
          e.preventDefault();
          errEl.textContent = "";
          const times = timesInp.value
            .split(/[,\s;]+/)
            .map((t) => t.trim())
            .filter(Boolean);
          const bad = times.find((t) => !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t));
          if (!times.length || bad) {
            errEl.textContent = "Enter valid 24-hour HH:MM times separated by commas (e.g. 09:00, 13:00, 19:00).";
            timesInp.focus();
            return;
          }
          const chosenDays = dayChecks.filter((d) => d.cb.checked).map((d) => d.day);
          if (!chosenDays.length) {
            errEl.textContent = "Select at least one active day.";
            return;
          }
          const slots = [];
          for (const d of chosenDays) {
            for (const t of [...new Set(times)]) {
              slots.push({ day_of_week: d, time_hhmm: t, timezone: tz, enabled: true });
            }
          }
          saveBtn.disabled = true;
          try {
            if (isSignedIn() && hooks()?.beFetch) {
              const ws = activeWorkspaceId();
              await hooks().beFetch("/api/channel-slots/" + encodeURIComponent(channelKey), {
                method: "PUT",
                body: JSON.stringify({ ...(ws ? { workspace_id: ws } : {}), slots }),
              });
            }
            const allLocal = safeLocalRead(LOCAL_KEYS.channelSlots, {});
            allLocal[channelKey] = slots;
            safeLocalWrite(LOCAL_KEYS.channelSlots, allLocal);
            notify(`Saved ${times.length} time slot${times.length === 1 ? "" : "s"} for ${plat}.`);
            closeModal();
          } catch (err) {
            errEl.textContent = err?.message || "Could not save channel slots.";
          } finally {
            saveBtn.disabled = false;
          }
        });
      },
      opener
    );
  }

  // ---------- 6. Inline Text-Anchored Client Review Comments (PZ-112) ----------

  function captureShareSelection(postText) {
    const textNode = document.querySelector("#share-body .text");
    const full = String(postText || textNode?.textContent || "");
    if (!textNode || !full) return null;
    const sel = typeof window.getSelection === "function" ? window.getSelection() : null;
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return null;
    const range = sel.getRangeAt(0);
    if (!textNode.contains(range.startContainer) || !textNode.contains(range.endContainer)) return null;
    const quote = sel.toString().trim();
    if (!quote) return null;

    // Compute plain-text character offset inside #share-body .text
    const preRange = document.createRange();
    preRange.selectNodeContents(textNode);
    preRange.setEnd(range.startContainer, range.startOffset);
    const start = preRange.toString().length;
    const end = Math.min(full.length, start + sel.toString().length);
    return {
      anchor_start: Math.max(0, start),
      anchor_end: Math.max(start, end),
      quote_text: quote.slice(0, 280),
    };
  }

  function ensureShareInlinePanel() {
    const dlg = document.getElementById("share-dialog");
    if (!dlg) return null;
    let panel = document.getElementById("share-inline-panel");
    if (panel) return panel;
    const pad = dlg.querySelector(".ask-pad");
    const commentsHost = document.getElementById("share-comments");
    if (!pad || !commentsHost) return null;
    panel = el("section", "cr-share-inline");
    panel.id = "share-inline-panel";
    panel.setAttribute("aria-label", "Inline text-anchored comments");
    commentsHost.after(panel);
    return panel;
  }

  function clearShareInlineView() {
    const panel = document.getElementById("share-inline-panel");
    const draft = panel?.querySelector("#cr-inline-body")?.value ?? activeShareSession?.pendingDraft ?? "";
    // Invalidate in-flight reads and writes before removing any prior quote.
    activeShareSession = null;
    shareInlineComments = [];
    shareAnchorDraft = null;
    shareReplyParentId = null;
    panel?.replaceChildren();
    panel?.remove();
    return draft;
  }

  const currentShareInlineView = session => activeShareSession === session && session?.isCurrent?.() === true;
  function inlineReviewUnavailable(session, res, data) {
    const changed = res.status === 409 && data?.code === "review_changed";
    // An older server can lack the optional inline route. Only its explicit
    // unavailability response retires the main review.
    const unavailable = [404,410].includes(res.status)
      && (data?.code === "review_unavailable" || data?.error === "Ye link ab kaam nahi karta, naya link mango");
    if (!changed && !unavailable) return false;
    if (currentShareInlineView(session)) session.onUnavailable(changed);
    return true;
  }

  async function loadShareInlineComments(session) {
    if (!session || !currentShareInlineView(session)) return;
    try {
      const res = await fetch(
        `${session.be}/api/share/${encodeURIComponent(session.token)}/comments`,
        { method: "GET", headers: { Accept: "application/json" } }
      );
      const d = await res.json().catch(() => null);
      if (!currentShareInlineView(session) || inlineReviewUnavailable(session, res, d)) return;
      if (!res.ok || !Array.isArray(d?.comments)) {
        if (session.pendingDraft) session.onRecoverNote(session.pendingDraft);
        return; // Unsupported or unavailable optional route: normal feedback still works.
      }
      shareInlineComments = d.comments;
      renderShareInlinePanel(session.pendingDraft);
      session.pendingDraft = undefined;
    } catch {
      if (currentShareInlineView(session) && session.pendingDraft) session.onRecoverNote(session.pendingDraft);
    }
  }

  function renderShareInlinePanel(preservedDraft) {
    const session = activeShareSession;
    if (!session || !currentShareInlineView(session)) return;
    const panel = ensureShareInlinePanel();
    if (!panel) return;
    const previous = panel.querySelector("#cr-inline-body");
    const draft = preservedDraft ?? previous?.value ?? "";
    const caret = document.activeElement === previous && previous
      ? [previous.selectionStart,previous.selectionEnd,previous.selectionDirection] : null;
    const postText = String(session.post?.text || "");
    const frag = document.createDocumentFragment();

    const head = el("div", "cr-inline-head");
    head.appendChild(el("h3", "cr-inline-title", `Inline anchored notes (${shareInlineComments.length})`));
    const pinBtn = el("button", "ghost small", "Anchor selected text");
    pinBtn.type = "button";
    pinBtn.addEventListener("click", () => {
      const captured = captureShareSelection(postText);
      if (!captured) {
        notify("Highlight a phrase in the post caption first, then click Anchor selected text.");
        return;
      }
      shareAnchorDraft = captured;
      renderShareInlinePanel();
      document.getElementById("cr-inline-body")?.focus();
    });
    head.appendChild(pinBtn);
    frag.appendChild(head);

    // Threaded list (roots + replies by parent_comment_id)
    const list = el("div", "list cr-inline-list");
    if (!shareInlineComments.length) {
      list.appendChild(el("p", "meta-text", "Select text in the caption to leave a text-anchored note. Approval rules above remain unchanged."));
    } else {
      const byParent = new Map();
      const roots = [];
      for (const c of shareInlineComments) {
        const pid = c.parent_comment_id || null;
        if (!pid) {
          roots.push(c);
        } else {
          if (!byParent.has(pid)) byParent.set(pid, []);
          byParent.get(pid).push(c);
        }
      }

      const renderNode = (c, depth) => {
        const item = el("div", "item cr-inline-item" + (depth > 0 ? " is-reply" : ""));
        const main = el("div", "main");
        const meta = el("div", "meta");
        meta.appendChild(el("span", "fwmed", c.author_name || "Reviewer"));
        if (Number.isInteger(c.anchor_start) && Number.isInteger(c.anchor_end) && c.anchor_end > c.anchor_start) {
          meta.appendChild(el("span", "meta-text", `Chars ${c.anchor_start}–${c.anchor_end}`));
        }
        main.appendChild(meta);
        if (c.quote_text) {
          const quote = el("blockquote", "cr-inline-quote", `"${c.quote_text}"`);
          main.appendChild(quote);
        }
        main.appendChild(el("div", "text", c.body || ""));

        if (depth === 0) {
          const replyBtn = el("button", "plain cr-mini-link", "Reply");
          replyBtn.type = "button";
          replyBtn.addEventListener("click", () => {
            shareReplyParentId = c.id;
            renderShareInlinePanel();
            document.getElementById("cr-inline-body")?.focus();
          });
          main.appendChild(replyBtn);
        }

        item.appendChild(main);
        list.appendChild(item);

        const replies = byParent.get(c.id) || [];
        for (const r of replies) renderNode(r, depth + 1);
      };

      for (const root of roots) renderNode(root, 0);
    }
    frag.appendChild(list);

    // Inline anchored comment form
    const form = el("form", "cr-inline-form");
    form.noValidate = true;

    if (shareAnchorDraft) {
      const chip = el("div", "cr-anchor-preview");
      chip.appendChild(el("span", "meta-text", `Anchored (${shareAnchorDraft.anchor_start}–${shareAnchorDraft.anchor_end}): "${shareAnchorDraft.quote_text}"`));
      const clr = el("button", "plain", "Clear");
      clr.type = "button";
      clr.addEventListener("click", () => {
        shareAnchorDraft = null;
        renderShareInlinePanel();
      });
      chip.appendChild(clr);
      form.appendChild(chip);
    }

    if (shareReplyParentId) {
      const repChip = el("div", "cr-anchor-preview");
      repChip.appendChild(el("span", "meta-text", "Replying to inline thread"));
      const clr = el("button", "plain", "Cancel reply");
      clr.type = "button";
      clr.addEventListener("click", () => {
        shareReplyParentId = null;
        renderShareInlinePanel();
      });
      repChip.appendChild(clr);
      form.appendChild(repChip);
    }

    const inputRow = el("div", "cr-inline-combo");
    const ta = el("input");
    ta.id = "cr-inline-body";
    ta.type = "text";
    ta.maxLength = 2000;
    ta.placeholder = shareReplyParentId ? "Write a reply..." : "Add an inline anchored comment...";
    ta.setAttribute("aria-label", "Inline anchored comment");
    ta.value = draft;

    const submitBtn = el("button", "ghost small", "Post note");
    submitBtn.type = "submit";
    submitBtn.disabled = !!session.sending;
    inputRow.append(ta, submitBtn);

    const fb = el("p", "meta-text");
    fb.setAttribute("role", "status");

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!currentShareInlineView(session) || session.sending) return;
      fb.textContent = "";
      const capturedInput = ta.value;
      const bodyText = cleanStr(capturedInput, 2000);
      if (!bodyText) {
        fb.textContent = "Enter a note first.";
        ta.focus();
        return;
      }
      const authorName = cleanStr(document.getElementById("share-name")?.value || "", 80);
      const anchor = shareAnchorDraft || {
        anchor_start: 0,
        anchor_end: Math.min(postText.length, 40),
        quote_text: postText.slice(0, 40),
      };
      submitBtn.disabled = true;
      session.sending = true;
      try {
        const res = await fetch(
          `${session.be}/api/share/${encodeURIComponent(session.token)}/comments`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              anchor_start: anchor.anchor_start,
              anchor_end: anchor.anchor_end,
              quote_text: anchor.quote_text,
              ...(shareReplyParentId ? { parent_comment_id: shareReplyParentId } : {}),
              author_name: authorName || "Reviewer",
              body: bodyText,
            }),
          }
        );
        const d = await res.json().catch(() => ({}));
        if (!currentShareInlineView(session) || inlineReviewUnavailable(session, res, d)) return;
        if (!res.ok || d.ok !== true) {
          throw new Error(d.error || "Could not post inline comment.");
        }
        const currentInput = panel.querySelector("#cr-inline-body");
        if (currentInput?.value === capturedInput) currentInput.value = "";
        shareAnchorDraft = null;
        shareReplyParentId = null;
        await loadShareInlineComments(session);
      } catch (err) {
        if (currentShareInlineView(session)) {
          (panel.querySelector(".cr-inline-form [role=status]") || fb).textContent =
            err?.message || "Could not post inline comment.";
        }
      } finally {
        session.sending = false;
        if (currentShareInlineView(session)) {
          const button = panel.querySelector(".cr-inline-form button[type=submit]");
          if (button) button.disabled = false;
        }
      }
    });

    form.append(inputRow, fb);
    frag.appendChild(form);
    panel.replaceChildren(frag);
    if (caret) {
      ta.focus({preventScroll:true});
      ta.setSelectionRange(...caret);
    }
  }

  function onShareViewOpened(session) {
    if (!session || !session.token || !session.be || typeof session.isCurrent !== "function") return;
    const before = activeShareSession;
    const same = before?.token === session.token && before?.be === session.be
      && before?.post?.text === session.post?.text;
    const anchor = same ? shareAnchorDraft : null;
    const parent = same ? shareReplyParentId : null;
    const draft = clearShareInlineView();
    activeShareSession = session;
    shareAnchorDraft = anchor;
    shareReplyParentId = parent;
    session.pendingDraft = session.inlineDraft || (same ? draft : "");
    void loadShareInlineComments(session);
  }

  // ---------- 7. State Export / Import for app.js Compose Lifecycle ----------

  function buildAltTextsArray() {
    const arr = [];
    const mainAlt = cleanStr(state.main_alt_text, 1000);
    const hasThreadAlt = state.thread_items.some((it) => cleanStr(it.alt_text, 1000));
    if (!mainAlt && !hasThreadAlt) return [];
    arr.push(mainAlt);
    for (const it of state.thread_items) {
      arr.push(cleanStr(it.alt_text, 1000));
    }
    return arr;
  }

  function getPostFields() {
    const out = {};
    const items = state.thread_items
      .map((it) => ({
        text: cleanStr(it.text, 70000),
        ...(cleanStr(it.media, 500) ? { media: cleanStr(it.media, 500) } : {}),
        ...(cleanStr(it.alt_text, 1000) ? { alt_text: cleanStr(it.alt_text, 1000) } : {}),
      }))
      .filter((it) => it.text || it.media);
    if (items.length) out.thread_items = items.slice(0, 25);

    const alts = buildAltTextsArray();
    if (alts.length) out.alt_texts = alts;

    const gid = ensurePostGroupId();
    if (gid) out.post_group_id = gid;
    if (state.signature_id) out.signature_id = state.signature_id;
    if (state.customer_id) out.customer_id = state.customer_id;
    if (state.repeat_every_days >= 1 && state.repeat_every_days <= 30) {
      out.repeat_every_days = state.repeat_every_days;
    }
    if (state.thread_delay_minutes > 0 && state.thread_delay_minutes <= 120) {
      out.thread_delay_minutes = state.thread_delay_minutes;
    }
    if (state.tag_ids.length) out.tag_ids = state.tag_ids.slice(0, 25);
    return out;
  }

  function getDraftFields() {
    const out = getPostFields();
    const detachedOut = {};
    for (const [plat, entry] of Object.entries(state.detached)) {
      if (entry && entry.detached) {
        detachedOut[plat] = {
          detached: true,
          text: String(entry.text || ""),
          date: String(entry.date || ""),
          time: String(entry.time || ""),
          platform_meta: entry.platform_meta && typeof entry.platform_meta === "object" ? { ...entry.platform_meta } : {},
        };
      }
    }
    if (Object.keys(detachedOut).length) out.detached_channels = detachedOut;
    return out;
  }

  function setPostFields(src) {
    state = createEmptyState();
    activeTab = "__global__";
    if (src && typeof src === "object") {
      if (Array.isArray(src.thread_items)) {
        state.thread_items = src.thread_items.slice(0, 25).map((it) =>
          typeof it === "string"
            ? { text: it, media: "", alt_text: "" }
            : { text: String(it?.text || ""), media: String(it?.media || ""), alt_text: String(it?.alt_text || "") }
        );
      }
      if (Array.isArray(src.alt_texts) && src.alt_texts.length) {
        state.main_alt_text = String(src.alt_texts[0] || "");
        state.thread_items.forEach((it, idx) => {
          if (!it.alt_text && src.alt_texts[idx + 1]) it.alt_text = String(src.alt_texts[idx + 1]);
        });
      }
      if (typeof src.post_group_id === "string") state.post_group_id = src.post_group_id.trim();
      if (src.signature_id) state.signature_id = String(src.signature_id);
      if (src.customer_id) state.customer_id = String(src.customer_id);
      const rep = Math.trunc(Number(src.repeat_every_days));
      if (Number.isFinite(rep) && rep >= 1 && rep <= 30) state.repeat_every_days = rep;
      const delay = Math.trunc(Number(src.thread_delay_minutes));
      if (Number.isFinite(delay) && delay >= 0 && delay <= 120) state.thread_delay_minutes = delay;
      if (Array.isArray(src.tag_ids)) state.tag_ids = src.tag_ids.map(String).filter(Boolean).slice(0, 25);
      if (src.detached_channels && typeof src.detached_channels === "object") {
        for (const [k, v] of Object.entries(src.detached_channels)) {
          if (v && typeof v === "object" && v.detached) {
            state.detached[k] = {
              detached: true,
              text: String(v.text || ""),
              date: String(v.date || ""),
              time: String(v.time || ""),
              platform_meta: v.platform_meta && typeof v.platform_meta === "object" ? { ...v.platform_meta } : {},
            };
          }
        }
      }
    }
    renderDetachedTabs();
    renderFormattingToolbar();
    renderThreadBuilder();
    renderParityStrip();
  }

  function resetState() {
    setPostFields(null);
  }

  function applyDetachedOverrides(sidePost, platformName) {
    const entry = state.detached[platformName];
    if (!entry || !entry.detached) return sidePost;
    const out = Object.assign({}, sidePost);
    if (cleanStr(entry.text, 70000)) out.text = entry.text;
    if (entry.date && hooks()?.validDate?.(entry.date)) out.date = entry.date;
    if (entry.time && hooks()?.validTime?.(entry.time)) out.time = entry.time;
    if (entry.platform_meta && Object.keys(entry.platform_meta).length) {
      out.platform_meta = cc()?.sanitizePlatformMeta?.(entry.platform_meta) || { ...entry.platform_meta };
    }
    const gid = ensurePostGroupId();
    if (gid) out.post_group_id = gid;
    return out;
  }

  async function onPostSaved(savedPost, meta = {}) {
    if (meta && meta.isServer && !meta.editing && savedPost && isSignedIn() && hooks()?.beFetch) {
      const gid = ensurePostGroupId();
      const extraDetached = Object.entries(state.detached).filter(
        ([plat, entry]) => plat !== savedPost.platform && entry && entry.detached && cleanStr(entry.text, 70000)
      );
      if (gid && extraDetached.length) {
        let createdCount = 0;
        for (const [plat, entry] of extraDetached) {
          try {
            await hooks().beFetch("/api/posts", {
              method: "POST",
              body: JSON.stringify({
                platform: plat,
                account: "",
                text: entry.text,
                date: entry.date || savedPost.date || "",
                time: entry.time || savedPost.time || "",
                timezone: savedPost.timezone || "Asia/Karachi",
                status: savedPost.status === "posted" ? "draft" : (savedPost.status || "draft"),
                workspace_id: savedPost.workspace_id || null,
                post_group_id: gid,
                ...(entry.platform_meta && Object.keys(entry.platform_meta).length ? { platform_meta: entry.platform_meta } : {}),
                ...(savedPost.customer_id ? { customer_id: savedPost.customer_id } : {}),
                ...(savedPost.signature_id ? { signature_id: savedPost.signature_id } : {}),
                ...(Array.isArray(savedPost.tag_ids) && savedPost.tag_ids.length ? { tag_ids: savedPost.tag_ids } : {}),
              }),
            });
            createdCount++;
          } catch {
            // Continue attempting remaining detached siblings
          }
        }
        if (createdCount > 0) {
          await hooks().reloadTeamPosts?.();
          notify(`Saved ${createdCount} detached channel post${createdCount === 1 ? "" : "s"} linked to group ${gid.slice(0, 10)}.`);
        }
      }
    }
    void loadStreak();
  }

  // ---------- 8. Mount & Initialization ----------

  function mountUI() {
    if (mounted) return;
    const composerMain = document.querySelector("#s-composer .composer-main");
    const mainTextarea = document.getElementById("p-text");
    if (!composerMain || !mainTextarea) return;
    mounted = true;

    // 1. Detached channel tabs + detached channel pane mounted above caption
    const tabBar = el("div", "cr-channel-tabs");
    tabBar.id = "cr-channel-tabs";
    tabBar.setAttribute("role", "tablist");
    tabBar.setAttribute("aria-label", "Composer channel tabs");

    const detachedPanel = el("div", "cr-detached-panel");
    detachedPanel.id = "cr-detached-panel";
    detachedPanel.hidden = true;

    // 2. Adaptive Formatting Toolbar + Emoji Popover mounted right above #p-text
    const formatBar = el("div", "cr-format-bar");
    formatBar.id = "cr-format-bar";

    const emojiPop = el("div", "cr-emoji-popover");
    emojiPop.id = "cr-emoji-popover";
    emojiPop.setAttribute("role", "dialog");
    emojiPop.setAttribute("aria-label", "Emoji picker");
    emojiPop.hidden = true;
    emojiPop.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && emojiOpen) {
        emojiOpen = false;
        renderEmojiPopover();
        document.getElementById("cr-emoji-toggle")?.setAttribute("aria-expanded", "false");
        document.getElementById("cr-emoji-toggle")?.focus();
      }
    });

    const captionLabel = composerMain.querySelector('label[for="p-text"]');
    if (captionLabel) {
      captionLabel.before(tabBar, detachedPanel);
      captionLabel.after(formatBar, emojiPop);
    } else {
      mainTextarea.before(tabBar, detachedPanel, formatBar, emojiPop);
    }

    mainTextarea.addEventListener("focus", () => {
      activeTextarea = mainTextarea;
    });

    // 3. Multi-part Thread & Delayed Comment Builder (collapsible composer-tools)
    const threadPanel = el("details", "composer-tools cr-panel");
    threadPanel.id = "cr-thread-panel";
    const threadSummary = el("summary", "", "Thread & delayed replies");
    threadSummary.id = "cr-thread-summary";
    const threadBody = el("div", "cr-thread-body");
    threadBody.id = "cr-thread-body";
    threadPanel.append(threadSummary, threadBody);

    // 4. Compose Parity Strip (Channel Sets, Synced Signatures, Tags, Repeat 1-30d, Next Open Slot, Streak)
    const parityStrip = el("section", "cr-parity-strip");
    parityStrip.id = "cr-parity-strip";
    parityStrip.setAttribute("aria-label", "Channel sets, signatures, tags, and queue slots");

    const captionOptions = document.getElementById("caption-options");
    if (captionOptions) {
      captionOptions.before(threadPanel, parityStrip);
    } else {
      composerMain.append(threadPanel, parityStrip);
    }

    // 5. Detached summary slot inside #p-variants-extra
    const variantsExtra = document.getElementById("p-variants-extra");
    if (variantsExtra && !document.getElementById("cr-variants-mount")) {
      const note = el("p", "hintline cr-variants-note");
      note.id = "cr-variants-mount";
      note.hidden = true;
      variantsExtra.before(note);
    }

    // React to platform, cross-post, workspace, and client-group changes
    const platSel = document.getElementById("p-platform");
    if (platSel) {
      const onPlatChange = () => {
        renderDetachedTabs();
        renderFormattingToolbar();
        renderThreadBuilder();
      };
      platSel.addEventListener("change", onPlatChange);
      platSel.addEventListener("destinationchange", onPlatChange);
    }

    const wsSel = document.getElementById("p-workspace");
    if (wsSel) {
      wsSel.addEventListener("change", () => void refreshAll());
    }

    const crossBox = document.getElementById("cross-chips");
    if (crossBox && typeof MutationObserver === "function") {
      new MutationObserver(() => renderDetachedTabs()).observe(crossBox, { childList: true, subtree: true });
    }

    window.addEventListener("omni:customers-changed", () => renderParityStrip());

    renderDetachedTabs();
    renderFormattingToolbar();
    renderThreadBuilder();
    renderParityStrip();
    void refreshAll();
  }

  async function refreshAll() {
    await Promise.allSettled([loadChannelSets(), loadSignatures(), loadTags(), loadStreak()]);
  }

  function boot() {
    mountUI();
  }

  window.OmniComposerRich = Object.freeze({
    init: boot,
    refreshAll,
    getPostFields,
    getDraftFields,
    setPostFields,
    resetState,
    applyDetachedOverrides,
    onPostSaved,
    onShareViewOpened,
    clearShareInlineView,
    getTags: () => tags.map((t) => ({ ...t })),
    getChannelSets: () => channelSets.map((s) => ({ ...s, channels: s.channels.slice() })),
    getSignatures: () => signatures.map((s) => ({ ...s })),
    getStreak: () => (streakInfo ? { ...streakInfo } : computeLocalStreak()),
    colorKeyFromHex,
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
