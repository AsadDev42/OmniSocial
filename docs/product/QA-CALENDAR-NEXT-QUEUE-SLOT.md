# Calendar respects the account's next queue slot

On r298, tapping **Next slot** for a Tuesday-only Instagram account scheduled its draft on Monday at 19:30. Calendar and Compose now use the same configured rule. The test verifies Tuesday at 14:00: the account's 10:00 slot is already taken by its own draft stored in UTC, but a separate Instagram account at 14:00 does not block it. A fully occupied 14-day window is reported without changing the draft. Undo restores the original draft; Compose selects the same slot without writing a queued post.

[`qa_calendar_next_slot.py`](../../scripts/qa_calendar_next_slot.py) covers the real Calendar and Compose controls in isolated Chromium with fictional accounts. No backend, provider connection or publish was attempted.

At 320, 390 and 1440 px, saving a Tuesday override in a second Settings tab also updates the already open Calendar's next choice. The new time survives reload and other records remain unchanged.
