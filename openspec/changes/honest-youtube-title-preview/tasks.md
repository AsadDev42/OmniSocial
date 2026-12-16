## 1. Show title guidance without changing drafts

- [x] 1.1 Trace preview, persistence and scheduler payload; confirm the official title limit.
- [x] 1.2 Reproduce the old first-line claim in Chromium, then show video-only advisory guidance and a persistent warning region.
- [x] 1.3 Verify Unicode boundaries, post type and platform switches, and the complete local draft from Compose through Queue and reload.

## 2. Verification

- `scripts/qa_youtube_title_preview.py`: failed against the old Composer copy and passed on the patched #64-based browser build at 320, 390 and 1440 CSS px. Covered supplementary and combining code points, the separate side-destination caption, the video and Short gates, warning removal, exact draft reload and reopening in Queue. All requests served local fixtures. Warning contrast was 5.46:1 in dark and 6.09:1 in light.
- Neighboring Chromium passes: Queue identity/reload at 390 and 1440; ordered carousel round-trip at 390 and 1440; media picker at 320, 390 and 1440 on the final run. An earlier draft run briefly restored the older carousel at 1440; this did not reproduce on the clean baseline or final rerun.
- Strict OpenSpec validation and JavaScript syntax check passed. `index.html` is untouched. No YouTube post, account connection, title persistence field, hosted backend check or provider validation was performed.
