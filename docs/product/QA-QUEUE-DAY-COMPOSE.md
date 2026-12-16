# Calendar day → Queue → New post

Verified against [main #84](https://github.com/AsadDev42/OmniSocial/commit/874b4d04d3f13e82a03afbc885834148b3a8da32) and the patch. Scope: Stage 02 basic creation actions, not a full planning/publishing sign-off.

**Before:** On a 320px or 390px phone, a populated Month date correctly opened the date-filtered Queue, but New post opened a blank date. At desktop widths, creating directly on the date already worked.

**After:** Calendar → populated day → Queue → New post opens Compose for the exact day and, for a fresh draft, an explicitly selected editable workspace. The same action has the visible date/workspace as its accessible description. No first-result account or assignee is inferred after a workspace change. A matching existing draft keeps its caption, existing time, and workspace; changing the day or leaving an edit requires confirmation. A stale handoff does not modify the form or queue. Clear date restores the ordinary New post behavior.

## Evidence

- The new test failed on unchanged main: at 320px the Compose date was empty after clicking the live feature entry point; expected `2026-12-22`.
- After the change, Chromium passed five check groups at each of 320px, 390px, and 1440px (15 grouped results): exact day across save/Back/reload and Clear date; stale modal and missing history rejection; independent draft, unsaved edit cancellation and original post preservation; editor's explicit day/workspace draft persisted through the local API; Viewer blocked and cross-workspace Personal draft stayed Personal.
- Synthetic workspace memberships and connections were in disposable SQLite. The test process did not run a scheduler or reach a provider host. No email, OAuth, social publish, or production deployment was tested.
- The Calendar layout/markup, logo, marketing pages, schema, API and provider implementation are unchanged.

Run from the repo root with Python Playwright, Chromium and `backend/node_modules`:

```sh
NO_PROXY='*' CHROMIUM_PATH=/path/to/chromium python3 scripts/qa_queue_day_compose.py
OPENSPEC_TELEMETRY=0 tools/product-workflow/node_modules/.bin/openspec validate preserve-queue-day-in-compose --strict
```

See the [implementation plan](../superpowers/plans/2026-12-16-preserve-queue-day-in-compose.md) and [OpenSpec](../../openspec/changes/preserve-queue-day-in-compose/).
