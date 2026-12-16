# Team invitation handoff

**Goal:** A new owner can open the existing invite form, create and copy the correct link, and continue their original job without hunting through Team or using browser Back.

**Architecture:** Carry the allowlisted task key on the explicit Team history entry. Use the current server workspace and role. Keep the canonical Team form and member-row copy action; no separate form, auto-send or automatic approval. Returning to a different or unconfirmed workspace goes through normal setup.

**Spec:** [Team invitation handoff](../../../openspec/changes/team-invitation-handoff/specs/workspace-team/spec.md).

## Steps
1. Use an exact #33 checkout, disposable SQLite and Chromium to reproduce the form and copy being outside the viewport, and original task not being surfaced. Keep channel status synthetic.
2. Reuse the #33 history pattern. Give the invitation heading an accessible focus target after verified membership; expose a task-labeled return beside it. Do not inherit this intent when opening Team directly or from an incoming invite.
3. Show the current workspace above the existing recipient controls. After a successful create or replace, move focus to that same member's single Copy action only when still on the same role, route and workspace. If member loading is delayed, let Refresh retry and do not create a replacement link automatically.
4. Verify at 320/390/1440: optional skip without mutation; link-only request/reload and return; workspace changes and role denied; existing join, replace/cancel and Team permission checks. Preserve Accounts, Calendar, auth, approved brand and APIs.
