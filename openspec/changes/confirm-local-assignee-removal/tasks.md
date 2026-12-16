## 1. Verify and implement
- [x] Reproduced immediate removal and unassignment on current main.
- [x] Added a cancel-first confirmation naming the assignee and impact; reused the browser save journal and personal ownership/session checks before Confirm and Undo.
- [x] Chromium at 320/390/1440: cancel, failed second write, confirm, Undo and reload, concurrent roster edit, changed sign-in before confirm, changed owner before Undo, and exact assignment scope.
- [x] Rechecked neighboring Team local/add/edit/assign and synthetic owner/viewer invitation-entry paths at 320/390/1440; no hosted permissions or actual sends tested.
