## 1. Scope and checks

- [x] 1.1 Trace Calendar preview, manual order, and storage. Preserve existing layout and permissions. Apply the Superpowers writing plan and UI/UX Pro Max keyboard focus and native-control guidance.
- [x] 1.2 Add scripts/qa_personal_feed_swap.py. Run the isolated browser fixture before implementation; the action should be missing.
- [x] 1.3 In composer-media.js, add a scoped choice and confirmation, then one fail-closed save, refresh and guarded Undo.
- [x] 1.4 Run syntax, strict spec, browser fixture and existing Calendar feed regression. Record what remains unverified.

## 2. Evidence and limits

16 December 2026, source e627f2a plus this slice. The original Calendar feed check passed and the swap fixture failed at the missing choice before implementation. After implementation:

- node --check composer-media.js and OpenSpec 2.4.1 strict change validation pass.
- scripts/qa_personal_feed_swap.py and scripts/qa_calendar_feed_grid.py pass in isolated Chromium at 320, 390 and 1440 CSS px. Fixtures block outbound requests. Team and active edit are synthetic exclusion states, not a hosted role test.
- Verified cancellation, stale save refusal, quota failure, unaffected rows and media, atomic two-draft save, Undo, stale Undo refusal, Calendar and Queue date agreement after reload. A future DST fold and shared time are ineligible.
- Not live-provider proof. No Team scheduling, multi-process transactional guarantees, cross-zone exchange, direct feed import, drag-to-swap, automatic posting, or cross-browser certification.
