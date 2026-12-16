## 1. Local and shared Team boundaries
- [x] Reproduce the misleading confirmation and compact row actions.
- [x] Keep one local role editor and distinguish navigation counts.
- [x] Verify local save, cancel, reload, Settings and workspace invitation behavior.

## Verification
Reproduced on b375e3a: setting a browser-only assignee to Admin announced a role grant and navigation showed “1 members.” Touch actions measured 40 px. The corrected row shows “Local role: Admin,” has a single editor via Edit, and touch controls measured 44 px.

- Chromium at 320, 390 and 1440 px: `scripts/qa_team_local_action_priority.py` covers edit/save, cancel, reload, keyboard focus, Team → Settings → Back, and Personal Compose. Its additional owner/viewer checks use fixture responses, not hosted roles.
- Same three widths: `scripts/qa_team_scope_labels.py` uses its own in-memory Express/SQLite server. A local Admin created no membership request. Inviting the same synthetic email produced one pending Editor, no additional active member and no external request.
- `node --test backend/test/cycle41.test.js`: 13 passed. OpenSpec strict validation passed.
- No email, hosted deployment, real provider interaction or full-product acceptance is asserted.
