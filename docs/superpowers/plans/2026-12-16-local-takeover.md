# Local WhatsApp takeover

A new user trying a sample thread must know that takeover is a local exercise, not a connected bot. A denied browser save must not leave an imaginary handover in their inbox.

1. Reproduce under Local inbox → sample → Take over at 320, 390 and 1440px. Compare thread, list, saved status and reload. Check the adjacent Campaigns cap and DM opt-out journeys.
2. Keep existing controls, styles and storage. Only change whatsapp-inbox.js local thread/list wording and stage the takeover write before displaying success. On failure show an inline recovery, keep the current state and allow retry.
3. Check blocked writes both ways, reload after each success, independent thread state, preview/draft regressions and no provider requests. No changes to backend, paid delivery, branding, scheduling or other modules.
