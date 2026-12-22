# System Patterns — Unified DM & Comments UX (`v107`)

## 1. Layout Architecture (Familiar Meta Business Suite / WhatsApp Web Pattern)
- **Compact Header + Action Bar**: Title + concise subtitle on the left; compact contextual actions on the right (`+ Log message` toggle + `Connected sources` jump on Messages; compact `Sign in for Comments` + `Sources & Listening` jump on Comments).
- **Single Horizontal Channel Filter Strip**: `#inbox-rail` and `#cm-rail` render as a clean horizontal scrollable pill bar across BOTH Desktop and Mobile (eliminates the awkward double-sidebar on Desktop and unlocks full width for Master-Detail!).
- **Desktop (`>= 960px`, non-`phone-shell`) — 2-Pane Master-Detail Split View**:
  - `.inbox-workspace` renders as a unified bordered workspace shell (`grid-template-columns: minmax(320px, 380px) minmax(0, 1fr)`), fixed comfortable viewport height (`clamp(480px, calc(100dvh - 220px), 760px)`).
  - **Left Pane (`.inbox-list-pane`)**: Sticky search + status filter + `Mark all seen` + count header, above independently scrollable scannable rows (`~88–104px` each). Active thread highlighted with OmniSocial violet tint + `3px` left accent bar. Auto-previews first visible conversation without falsely marking it read until clicked.
  - **Right Pane (`.inbox-detail-pane`)**: Sticky Thread Header (`Avatar + Platform badge`, Sender, Platform & Account `<select>`, `Mark done ✓`, `Unread`, `Delete`) → Pinned Parent Post Context Banner (`#s-comments` only) → Independently scrollable Chat Timeline (full sender history + incoming/outgoing bubbles + inline reaction bar) → Sticky Quick-Reply Chips + Reply Composer with visible violet **Send** button (`Enter` sends, `Shift+Enter` newline).
- **Mobile (`< 960px` & `html.phone-shell`) — Native List → Focused Thread Drill-Down**:
  - `data-thread-open="false"`: Full-width scannable list starting high above the fold (`firstRowY < 340px`), detail pane hidden.
  - `data-thread-open="true"`: Header, `#in-add`, channel pills, list pane, and secondary source docks cleanly hide; `.inbox-detail-pane` fills the viewport between topbar and `#bottomnav` as a flex column so the **sticky reply composer + Send button sit cleanly ABOVE `#bottomnav`** with zero overlap!
- **Secondary Connected Sources Dock**:
  - `#inbox-sources` (Messages) and `#comments-sources` + `.listening` (Comments) dock cleanly below `.inbox-workspace` — always accessible, never pushing live messages/comments off the top of the screen.

## 2. Single Source of Truth State Management
- All DM & Comment replies, reactions (both Comment platform-native reactions and DM quick emoji reactions), statuses (`new`/`read`/`replied`/`closed`), account assignments, and deletes live in `app.js`'s `inbox` state + `store.set("sm-inbox", inbox)` + `renderNavCounts()`.
- `walkthrough-2026-12-21.js` no longer wraps `.inbox-item` in `.wt-cardwrap` or mutates `sm-inbox` behind `app.js`'s back.
- `meta-inbox.js` restores `panel` cleanly into `#inbox-sources` every time the user switches back from Comments to Messages.
