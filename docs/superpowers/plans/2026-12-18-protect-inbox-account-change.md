# Verify the receiving account before saving

A Manual Inbox reader can change the receiving account while its message is still unsent. Reproduce a second tab removing that destination while the account prompt is open. Verify the stale prompt cannot move the message, then reload and choose a current account. Confirm the original message, unsent reply and status survive the blocked attempt and the fresh correction across mobile and desktop. Reuse the existing dialog and feedback pattern; no design/layout, API, provider or data schema change.
