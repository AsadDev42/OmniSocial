# Manual publishing handoff implementation plan

**Goal:** Give a visitor the exact server setup destination and tell a Queue operator what can be recorded, not just copied.

- Follow Publishing guide from a fresh browser to the app's existing Account and sync panel. Do not start a connection or upload local data.
- Reproduce the synced Personal YouTube Ready card that offers Mark as posted even though its action rejects synced entries. Reuse the existing exact-post delivery reader instead of introducing a second record or send action.
- Keep Copy title, Copy caption, original media, and the browser-only Mark as posted flow. Check the two scopes side by side and audit all fixture requests for writes.
- Preserve the approved brand, tokens, Calendar, scheduler, role permissions and API.
