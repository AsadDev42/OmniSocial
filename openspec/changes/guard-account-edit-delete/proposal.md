## Why
The local account editor and delete confirmation used a tab's old list to save all accounts. In two tabs, a stale edit or delete removed accounts saved in the other tab.

## Scope
Guard the exact browser record before a prompt and immediately before saving. Keep the existing edits, confirmation and local note/mark behavior. Use the existing browser storage journal for changes that affect multiple records. No change to login, provider status, app design, routes, or storage schema.
