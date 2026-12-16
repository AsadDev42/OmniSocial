# Preserve the Calendar's planning context

**Goal:** Keep the date in view when switching Calendar modes, and do not apply a date decision from a Calendar visit the user has left.

**Approach:** Replace the independent week/month offsets with one calendar date cursor. Bind deferred Calendar actions to their original route visit and date filter, then apply the already-existing draft, role and queue ownership checks. The calendar grid, card layout, approved brand, API and provider behavior stay unchanged.

**Specs:** [Calendar context](../../../openspec/changes/keep-calendar-context/).

- [x] Capture failing Month ↔ Week and Back/Forward cases through the running app before changing it.
- [x] Share a civil-date cursor across both views. Only Today intentionally resets to the current Karachi date.
- [x] Prevent a previous Calendar visit from committing a due-date move or replacing a draft's day.
- [x] Re-check the new cases, direct Calendar actions, Queue handoff, and legitimate Cancel/Undo. Record actual test limits.
