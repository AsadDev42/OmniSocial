# Private Support draft exit

Start at the app’s account menu → Help and support. Before this repair, clicking Close after writing a request or pressing Escape while writing a reply immediately discarded the only copy. This reproduced at 320, 390 and 1440 px on f3c1767.

Close and Escape now share one exit check. Cancel is the safe default. Cancel keeps the exact typed text; Discard and close does not record it. A clean dialog returns focus to the account menu immediately. If a request or reply is still saving, its receipt remains visible. Changing the authentication session still clears private text and its exit confirmation without asking the next user about it.

## Verified

- `CHROMIUM_PATH=/tmp/chromium python scripts/qa_support_draft_exit.py`: three viewport cases with disposable Express/SQLite and configured fixture staff. Checked exact request and reply retention, explicit discard, clean focus return and session invalidation during confirmation. No discarded text in browser storage or the backend.
- At 390 px, held a real disposable request receipt and a reply receipt separately. Close/Escape kept in-flight saves visible and each committed exactly once. No outside requests, emails or notifications.
- `openspec validate reply-to-private-support --strict`, syntax and diff checks passed. No API, schema, authentication, brand, theme, page shell, Calendar or routing change.

The fixture does not certify a real hosted support installation, mobile browser hardware or page reload behavior.
