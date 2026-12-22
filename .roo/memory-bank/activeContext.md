# Active Context — v107 DM & Comments UX Revamp

- **Branch / Worktree**: `feat/gsd-v107-inbox-comments-ux` in `C:\Users\ASAD\Documents\Omni Social\gsd-v107-inbox-ux` (based on `origin/main` `98eb7a2` `v106`).
- **Active Skill Stack (`skill-router`)**: `ui-ux-designer` + `gsd-ui-review` + `roo-flow` + `ralph-loop` (`empirical-validation`).
- **User Goal**:
  - Revamp **Messages (`#s-inbox`)** and **Comments (`#s-comments`)** to use familiar, industry-standard UX patterns (Meta Business Suite / WhatsApp Web / Instagram DM / Front) so users have zero friction performing any action.
  - Fix every positioning, placement, overlap, and above-the-fold layout defect on both Desktop and Mobile (Light, Dark, and `html.phone-shell`).
  - Preserve 100% of OmniSocial's branding, design system tokens, and existing features.
- **Baseline Empirical Defects Captured (`v106`)**:
  1. `firstRowY = 471px` Desktop DM, `572px` Mobile DM, `616px` Mobile Comments (first comment cut in half behind `#bottomnav`!).
  2. Desktop (`1440×900`) lacked Master-Detail Split View (`split = false`); opening a message hid the entire list and forced Back-button ping-pong.
  3. Mobile open thread kept page header, Log box, and platform pills above the thread, pushing `.chat-compose` completely OFF-SCREEN below `#bottomnav` (`compAboveNav = false`) and slicing Comments reaction buttons in half behind `#bottomnav`.
  4. No visible Send button beside `.chat-compose textarea` (relied on hidden `"press Enter"` hint).
  5. Competing dual-UX (`walkthrough-2026-12-21.js` `.wt-cardwrap` vs `app.js` `.chat`) caused duplicate reaction labels (`You: Like` + `Reacted like`), dangling bottom-right timestamps, bloated 165px rows, and `localStorage` vs in-memory state desync.
  6. `meta-inbox.js` moved `Facebook and Instagram messages` to `#comments-sources` when visiting Comments and failed to move it back when returning to Messages (`inboxSources` was `undefined`).
  7. Desktop sidebar `#nav button .count.alert` squashed into flat 8px ovals due to `app.css:3092` `height: 8px; line-height: 0;` clashing with `walkthrough-2026-12-21.css:39`.
