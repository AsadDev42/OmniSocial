## Context
The app is static files with browser storage. Contacts is the one place that holds people, so the funnel links to Contacts instead of keeping its own list.
## Decisions
- **People join a funnel by choice.** The map reads Messages, Comments, WhatsApp and Outreach on this device only to list people. Saving one or more picked local WhatsApp chats to Contacts is allowed. The bulk Contacts sync still never reads the local WhatsApp store.
- **No visit or click numbers.** A static export cannot measure them, so the map shows saved leads and stages only.
- **Form leads return by CSV.** Exported pages post to the owner's form service. The import matches the funnel by name and keeps the `utm_source` tag.
- **One request function owns the session.** An answer is dropped if the token or server changed while it was loading. Errors keep `status` and `code` so each page can say what to do.
- **Nothing on the WhatsApp page sends a message** unless the companion is connected. Labels say so.
## Risks
- Most of the code removed in `64a4794` is still missing. Nineteen older tests fail on untouched `main`; eighteen still fail here. Most of them describe that code. The others describe Campaigns, the website tour and a module the app does not load. Restoring the code is separate work.
- 126 Python QA scripts look for an entry screen (`#entry-manual`) that `main` no longer has. They were not updated or run.
