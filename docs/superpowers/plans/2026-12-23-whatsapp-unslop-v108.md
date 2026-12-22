# WhatsApp Unslop Single-Page Hub & Global P0 Design Fixes (`v108`) Implementation Plan

> **For agentic workers:** Executed under Mandatory Tri-Stack (`GSD` + `Roo Code/RooFlow` + `Ralph Loop`) + `superpowers` + `unslop` / `unslop-ui` / `anti-ui-slop`.

**Goal:** Eliminate all WhatsApp layout clutter, overlaps, redundant headings, and above-the-fold burial by transforming `#s-whatsapp` into a clean, unslopped, single-page 4-tab workspace (`Chats` · `Automation` · `Tools & Profile` · `Setup`) with an industry-standard Master-Detail chat UI on Desktop and full-screen thread drill-down on Mobile — plus fix the 4 global P0 visual/contrast bugs found in the 18-screen design audit.

**Architecture:** Preserve 100% of existing WhatsApp DOM IDs, localStorage keys, and backend API wiring across `app.js`, `whatsapp-inbox.js`, and `walkthrough-2026-12-21.js`. Build a clean 4-tab workspace shell (`#wa-hub-head`, `#wa-hub-tabs`, `#wa-panel-chats`, `#wa-panel-automation`, `#wa-panel-tools`, `#wa-panel-setup`) that organizes existing panels into their dedicated tabs with zero DOM duplication. Upgrade `#wa-inbox-grid` into a crisp 2-pane split workspace (left avatar/contact list with integrated search & triage pills; right sticky thread header + left/right WhatsApp bubbles + sticky bottom composer with inline `Reply` / `Internal note` / `Saved replies` mode switcher).

**Tech Stack:** Vanilla ES2022 JS (`whatsapp-inbox.js`, `app.js`, `walkthrough-2026-12-21.js`), semantic CSS tokens (`design-tokens.css`, `walkthrough-2026-12-21.css`), Node `node:test`, Headless Chromium CDP verification.

## Global Constraints
- Zero feature removal across WhatsApp (chats, triage, search, 24h CSW window, takeover, assign, resolve, save to contacts, whisper notes, saved replies, automation rule preview/drafts, agent preferences, schedule/labels, business profile, custom logic, Meta Cloud API & companion setup all stay 100% functional).
- Keep OmniSocial's exact brand identity and design system tokens (Light & Dark); zero teal accent leak (`--color-accent: #6d28d9`).
- Strict CSP: zero inline `style="..."` or `on*=` attributes; `index.html < 70,000` LF bytes.
- Messages and Comments remain separate sidebar destinations.
- Forced-update `v108` lockstep across all 6 files (`version.json`, `update-check.js`, `sw.js`, `index.html`, `technical-architecture.drawio`, `FORCED-UPDATE.md`).

## Review Focus (Top Failure Modes to Pin with Tests)
1. Switching tabs (`Chats` ↔ `Automation` ↔ `Tools & Profile` ↔ `Setup`) must never drop backend/local WhatsApp state or leave closed `<details>` overlapping visible inputs.
2. Mobile (`360px`, `390px`) & `html.phone-shell` Chats list must show >= 3 full conversations above `#bottomnav`, and opening a conversation must hide outer chrome so the sticky reply composer sits cleanly ABOVE `#bottomnav`.
3. Switching composer mode (`Reply` / `Internal note` / `Saved replies`) inside a chat must keep `#wa-reply-form`, `#wa-whisper-box`, and `#wa-saved-replies` accessible and cleanly above `#bottomnav` with zero overlap.
4. Dark Mode & Light Mode contrast across WhatsApp, Inbox, Comments, Analytics, Competitors, Composer, Team, and Settings must meet WCAG AA (`>= 4.5:1` normal text, `>= 3.0:1` large/UI).
5. Mobile `#bottomnav` must sit flush with opaque bottom backing so zero page text peeks underneath it on any of the 18 screens.

---

### Task 1: Upgrade `whatsapp-inbox.js` Chat Rows, Bubble Structure, Inline Actions & Sticky Composer Modes
- Modify `whatsapp-inbox.js`:
  - Render crisp scannable conversation list rows (`renderConversationList`) with circular initials avatar, bold name, right-aligned timestamp, unread badge pill, and compact status chips.
  - Render clean incoming (`.wa-msg-in`) vs outgoing (`.wa-msg-out`) vs whisper note (`.wa-whisper-note`) chat bubbles (`renderMessages`) and auto-scroll `#wa-inbox-thread` to bottom on thread open/send.
  - Wire inline composer mode tabs (`Reply` / `Internal note` / `Saved replies`) right inside `.wa-thread-pane` and support `Enter` to send / `Shift+Enter` newline in `#wa-reply-text`.
  - Expose clean `data-wa-thread-open` state on `#s-whatsapp` alongside `reader.dataset.threadView` so Mobile & `phone-shell` hide outer page chrome during full-screen thread drill-down.

### Task 2: Build the 4-Tab WhatsApp Single-Page Workspace Hub (`walkthrough-2026-12-21.js` & `app.js`)
- Modify `walkthrough-2026-12-21.js`:
  - Upgrade `whatsappExtra()` into `buildWhatsAppHub()` which wraps `#s-whatsapp` into a crisp header + 4-tab segmented bar (`Chats`, `Automation`, `Tools & Profile`, `Setup`), docking `#wa-inbox` into `Chats`, `#wa-rule-preview` + Agent preferences + Quick Automation + Custom Logic into `Automation`, Schedule & Labels (with live scheduled list + remove) + Business Profile (with live preview card) into `Tools & Profile`, and `.wa-connection-methods` + `#wa-companion` + `.wa-related` into `Setup`.
  - Fix `teamExtra()` to insert `#wt-team` after `.sub` (eliminating orphaned subtitle on My Team).

### Task 3: Unslop CSS + Global P0 Contrast & `#bottomnav` Fixes (`design-tokens.css`, `walkthrough-2026-12-21.css`)
- Modify `design-tokens.css`: align light `--color-accent` (`#6d28d9`), `--color-accent-hover` (`#5b21b6`), `--color-selection-bg` (`#6d28d9`) with OmniSocial Violet.
- Modify `walkthrough-2026-12-21.css`:
  - Add clean 4px-grid unslopped CSS for the 4-tab WhatsApp Hub, Master-Detail split desktop chat, left/right chat bubbles, inline composer mode tabs, and full-screen mobile thread drill-down (Light & Dark + `phone-shell`).
  - Dock `#bottomnav` cleanly at viewport bottom with opaque safe-area backing (eliminates text bleed underneath navbar across all 18 screens).
  - Fix all WCAG AA contrast failures (`--wt-violet-solid: #7c3aed` dark, `.ad-hm.lv4`, `.comp-add-plus`, `.ghost.danger` `#b91c1c`, `.pv-avatar` `#c1255b`).

### Task 4: Ralph Loop Empirical Headless Chromium Verification (Max 5 Iterations)
- Write `<scratch>/wa_unslop_audit.mjs` testing ALL 4 WhatsApp tabs (`Chats` list + open thread + reply/note/saved-reply/takeover/resolve + `Automation` + `Tools & Profile` + `Setup`) on Desktop `1440×900` (Light & Dark), Mobile `390×844` (Light & Dark), `360×800`, and `phone-shell` (`980×1700`), visually inspecting every screenshot and fixing any defect until 100% GREEN.
- Re-run `overall_design_audit.mjs` across all 18 screens to prove zero regressions and verify the global P0 contrast & bottom-nav fixes.

### Task 5: Lockstep Bump `v108`, Regression Test, CI/Backend Gates & Push to `origin/main`
- Add `backend/test/whatsapp-unslop-v108.test.js`, bump all 6 `v108` lockstep files, update `CHANGES.md` & `.roo/memory-bank/`, run `workflow-gate.mjs --ci` (`7/7`), `mobile/bundle.mjs`, carousel smoke, and backend test suites, commit atomically, merge `--ff-only` to `main`, and push to `origin/main`.
