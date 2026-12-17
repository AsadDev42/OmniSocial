## 1. Plan and validate
- [x] 1.1 Reproduce two-tab overwrite; trace Queue → Compose → persisted destinations → Calendar and downloads.
- [x] 1.2 Reuse the alert, actionable recovery guidance and existing queue comparison; no schema, permission or theme change.

## 2. Build and verify
- [x] 2.1 Add browser regression for sibling changes and confirmation-time changes.
- [x] 2.2 Guard local Compose immediately before mutation in app.js.
- [x] 2.3 Run stale-edit, CSV, Carousel and workspace checks, recording limits separately.
- [x] Check dirty and clean Cancel editing, Escape, explicit discard, exact separate draft, and the existing Calendar handoff.
