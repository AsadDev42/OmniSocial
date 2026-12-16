# WhatsApp local draft save recovery

Baseline: main after PR #36 (`592692d`). A denied local storage write previously displayed a saved confirmation; reload restored the older text. The selected conversation now gets a save confirmation only after its browser write succeeds.

## Browser evidence

- At 320, 390 and 1440 CSS px, switch between two synthetic conversations, save one reply and reopen it after reload. Nothing appears in the message timeline or leaves the browser.
- Deny the local thread write with `QuotaExceededError`. The original saved reply stays intact after reload; before leaving, the unsaved editor text remains available and the notice explains how to retry or copy it.
- Deny the write with `SecurityError`, then restore writes and retry without retyping. The updated multiline draft survives reload and remains isolated to the selected conversation.
- The error fits inside the viewport and does not add horizontal overflow. Existing narrow-screen Saved Replies action overflow was not changed.
- Browser regressions passed: 3 local draft widths, 3 manual inbox widths, 4 local HTTP workspace and role cases, 2 reply-window cases and 2 message-boundary cases. The browser checks use synthetic conversations and local test responses; no live delivery or hosted environment was tested.

## Out of scope

Save preview, assignment, takeover, cloud draft storage, provider delivery, and older storage formats were not changed. The local Save preview button still needs its own denied-storage handling.
