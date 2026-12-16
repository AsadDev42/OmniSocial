# Retain workspace drafts through Personal sync

**Goal:** An older device cannot remove drafts the owner-facing workspace delete flow says will be retained.

**Architecture:** Treat the Team-to-Personal move as a write to each original post owner's Personal dataset, and advance its review revision inside the existing SQLite savepoint. Keep the current conflict/recovery response. No API schema or UI changes.

**Spec:** [Personal sync on workspace removal](../../../openspec/changes/retain-deleted-workspace-drafts/).

1. [ ] Use the real API for disposable logins, Team invitation, ordinary Personal and Team drafts, and the two cached Personal versions. Confirm ordinary stale upload behavior on the baseline.
2. [ ] Add the one transactional revision update in backend/src/connect-team.js; exercise both authors, a fresh edit and an unrelated user.
3. [ ] Verify existing Team, queue/share revocation and sync behavior. Report only the local SQLite and HTTP evidence.
