# Restore team decisions (lost features, group A)

Spec: `openspec/changes/restore-team-decisions/`. Base: `feat/basics-v110`. Branch: `feat/restore-lost-features`.

1. List what commit `64a4794` removed, group it by what a person could do, let the owner choose. Done, group A chosen.
2. Drop what v110 already restored: connecting accounts, the do-not-contact list in the browser.
3. `team-approval.js`: review dialog, opinions, approval rule, "Change status" goes through the dialog.
4. `delivery-check.js`: held posts first in Publishing status, one dialog to record what was found, no Requeue while held.
5. `outreach-stops.js`: join the browser list and the server list, stops win, "Allow again" travels too.
6. Tests against the real server code in memory; break the code on purpose to see them fail.
7. Browser check on phone and desktop, light and dark, by role.
8. Merge the other session's v110 commits here, run everything again, then one merge back. Version numbers and the push to `main` stay with that session.

Not in this plan: groups B and C. Items that touch Write a post wait for the media work of the other session.
