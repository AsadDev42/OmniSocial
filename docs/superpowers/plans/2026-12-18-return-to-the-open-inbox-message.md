# Keep the manual Inbox reader when logging another message

An operator reading one exact record may start Log message to capture a separate message. Back and Escape should return to the first record, not lose it. Save should open the exact new record without changing the first one. From the plain inbox list, keep the existing log-and-return-to-list flow.

Preserve the existing single form, filters, manual status, storage and account/owner guards. Store only a non-sensitive parent marker in the tab’s existing Inbox history, with no content or handles. No new routes, providers, API calls, styling, logo or Calendar change.

1. Reproduce the lost parent from actual Inbox controls with same-sender fixtures on two accounts.
2. Keep a reader-created capture as its own history entry; cancel, Escape and browser Back restore the original reader.
3. Verify exact new capture after save and reload, Back through both readers, the original filter and data unchanged on cancel, and adjacent list behavior at 320/390/1440.
