# Copying a workspace invitation when clipboard access is blocked

16 Dec 2026 · Baseline `cf347d9` (#34) · Local evidence

**Before:** Chromium denied the clipboard write in all three tested viewport widths. OmniSocial said to select text manually, but there was no field to select.

**After:** The same member-row Copy action still copies directly when permitted. If denied, the existing modal explains the failure and offers Reveal link. The field remains absent until the user asks and a new read confirms the same workspace, member, role, pending revision and expiry. Then the same-origin URL is selected in a read-only field for manual copy. No email is sent. Cancel closes without revealing, and revealed text is cleared when the modal closes, the page is left/hidden, the scope changes, or 60 seconds elapse.

**Verified at 320, 390 and 1440 CSS px:** actual Express registration and invite writes into disposable SQLite; direct clipboard success; actual Chromium permission denial via CDP; keyboard and touch reveal, selection, a failed freshness read with retry, denied reveal for replaced revision and changed role, Escape and 60-second scrub, unchanged location/history and DOM text privacy. Existing Team handoff remains exercised by the same test. There were no external requests, new writes, messages or provider calls. The link was not captured in a screenshot.

**Boundary:** Native mobile clipboard affordances outside Chromium, deployed auth, provider connections and delivery were not certified. This work does not change the backend, the session's existing invite-link storage, audit events or the approved brand.

Run: `CHROMIUM_PATH=/path/to/chromium python3 scripts/qa_team_invite_handoff.py`.
[Plan](../superpowers/plans/2026-12-16-recover-invitation-copy.md) · [OpenSpec](../../openspec/changes/recover-invitation-copy/proposal.md)
