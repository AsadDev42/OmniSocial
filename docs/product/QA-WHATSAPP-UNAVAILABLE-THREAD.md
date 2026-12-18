# Remove an unavailable WhatsApp conversation from the list

**Before:** the active conversation's exact refresh could return not found, but the same conversation stayed clickable and still counted toward unread messages. The baseline browser test failed on that surviving row.

**Now:** the app removes only that row and updates the unread count. Other conversations remain. The unavailable reader says why it stopped; unsaved reply and note text remain available to copy and sending remains disabled. Refresh is explicit, not an automatic retry of the unavailable thread.

**Evidence:** Chromium with the actual module and disposable read-only responses verifies the unavailable thread, the unrelated remaining conversation, unread 3 → 2, preserved fields, disabled Send, and recovery by Refresh. It also covers visibility, late workspace responses, 401/403, 502 backoff and local fallback. No provider traffic or hosted availability was tested.

**Release security:** pre-existing current-workspace, view-epoch and authorization checks still dominate the not-found handler. The difference filters exactly the already-open row ID and repaints existing controls. It adds no endpoint, permission, dependency, write or input field; no external fuzzing is part of this local UI change.
