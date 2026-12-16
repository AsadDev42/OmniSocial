## Design

Reuse the shared add-account validation, optional exact profile URL and storage. Only the inbox call skips the platform chooser. It retains sender, text, type and date in the current capture, selects the exact saved account, and focuses the receiving account control. Existing accounts remain managed in Social accounts.

Treat the dialog as a provisional action. Compare capture visit, workspace, sign-in, form and saved-account snapshot before committing. A cancelled, stale or failed action creates no account and never logs or sends the message. No data migration and no API changes.
