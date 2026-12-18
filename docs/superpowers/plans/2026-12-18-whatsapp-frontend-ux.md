# WhatsApp frontend UX: fewer boxes, quieter controls

Plan and route lock: Inbox → Connected DMs → select an existing source; Comments stays separate. WhatsApp → select conversation → read/reply → Back to conversations on narrow screens. Desktop retains list and thread together. The dedicated WhatsApp tab retains connection setup and local rule practice. No new route, app shell, logo, shadcn/ui tokens, Calendar, permission, provider, or backend change.

UI/UX Pro Max search: mobile navigation, focus and touch targets in the UX domain. Apply larger touch targets and spacing in existing tokens only. Use separators rather than card stacks. Leave the composer and human takeover prominent. Move assignment, resolve and contacts to a single secondary disclosure. Keep setup copy honest about the unavailable phone confirmation.

Acceptance: default sources visible without provider fetch, manual capture stays separate; keyboard/touch selects a thread, hides the list at mobile width, returns focus to the same thread row, and retains text on reopening the same thread. Desktop preserves two panes. Verify light/dark and mobile 320/390, desktop 1440. Test setup handoff, secondary actions, and existing scope/cleanup. No live sends.

## Checks and limits

- Six Chromium passes at 320/390/1440 in Light and Dark: sources visible before fetching, shared and dedicated reader show the same selected workspace, mobile Back returns focus, draft stays on reopening, cancel protects unsaved text, refresh adds a fixture message without clearing the draft, secondary controls are collapsed, Comments and setup routes open, and no provider send occurs.
- 39 local WhatsApp/Meta/sync/governance checks passed, including stale-device conflict and workspace removal retaining Personal drafts. Workflow gate 7/7, 297 strict OpenSpec items. Reviewed source scope, stale request guards, boundaries and diff for credentials; no backend or new dependencies.
- No real Meta account, hosted synchronization, mixed-provider feed, new provider coverage, or phone-led signup was verified by the fixture.
