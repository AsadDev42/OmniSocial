# Fit sidebar navigation targets

**Goal:** Let people use the main navigation and sidebar toggle comfortably without covering the OmniSocial wordmark or taking width away from the Calendar.

**Architecture:** Use the existing medium control token only for sidebar navigation and collapse/expand. At compact-tablet widths, stack the existing wordmark and toggle in the expanded header to avoid overlapping their boxes. Keep the rail, scroll behavior, route logic and mobile navigation unchanged.

**Test:** Reproduce the 36px fine-pointer sidebar rows and the tablet overlap before the fix. Verify both pointer sizes, exact mobile and Calendar geometry, expanded/compact Sidebar, keyboard focus, keyboard-reachable last item, and short viewport resizing.

**Not touched:** Brand assets or dimensions, marketing site, Queue or Calendar CSS, WhatsApp, API or storage.

## Evidence
- On current main at 16c8e39 the fine-pointer collapse toggle and route rows measured 36px. At 768px touchscreen width, the wordmark box reached x=147px while the toggle began x=123px; the boxes overlapped by 24px.
- On the candidate the same controls were 40px on fine and 44px on coarse at both 768px and 1440px. The tablet wordmark and toggle no longer overlap, and the original wordmark remained 131px wide; the compact mark remained 26px. The 176px, 240px and 68px sidebar widths stayed unchanged.
- At 540px viewport height, the independently scrolling sidebar still reaches Settings by Tab or touch. Compose and Calendar stay reachable in both mobile widths, 320 and 390. The Calendar grid x position, width, height and track sizes are unchanged on return. No backend or provider was used.
- Reproduce with `CHROMIUM_PATH=/path/to/chromium python scripts/qa_sidebar_targets.py`.
