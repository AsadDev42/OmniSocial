# Recover a blocked invitation copy

**Goal:** A verified Team operator can deliberately reveal and manually copy the same pending invite after automatic clipboard access is denied. Copy is never an email send.

**Architecture:** Keep the single member-row action. Reuse the built-in dialog, present instructions before a reveal, and recheck the current workspace, role, member and revision first. Put only the same-origin URL in a read-only selected field. Clear it on close, hidden page, route change, auth change and a short timeout.

**Tech stack:** Existing dialogs/design tokens, Browser Clipboard API, actual GET members endpoint and pending-invite cache, Chromium and loopback Express/SQLite.

**Spec:** [Invitation-copy recovery](../../../openspec/changes/recover-invitation-copy/specs/workspace-team/spec.md).

1. Reproduce automatic copy blocked, no selected text, and no outbound activity on #34.
2. Add a private recovery to the invitation action only. Do not send, add storage, expose URLs to the general post copy UI or relax invite checks.
3. Verify keyboard and touch at 320/390/1440, stale revision, role loss, expiry and the ordinary clipboard path. Run first-run/Team smoke and frozen identity checks. Record what remains provider-only.
