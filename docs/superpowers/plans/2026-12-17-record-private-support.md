# Record private support requests

## Product flow

1. Start from the existing Help destination; guide visitors without a configured personal server to troubleshooting, not a simulated ticket form.
2. A signed-in customer enters category, subject and problem description themselves. Clearly say this saves a private record on the configured server and does not send it to staff.
3. Create one persisted record per explicit submit. The retry carries the same idempotency key and normalizes whitespace consistently. Show the database-backed reference only after success.
4. The same account can open its history and exact record after a reload or restart. A different account, even an admin in the same workspace, cannot view it.
5. Preserve the submission on error in the form, and never forward the request to GitHub, an inbox connector or a paid service.

## Files and checks

- Add an account-owned table strictly after the existing positive delivery-receipt migration.
- Add an isolated REST module behind existing bearer authorization and the registered-route privacy logger.
- Prove normal creation and retry, exact reference, signed-out/other-account consequences, restart durability, and account deletion.
- Staff operations, replies, close/reopen, guest lockout intake, email, attachments, diagnostics and hosted operation remain open. Do not claim support delivery.
