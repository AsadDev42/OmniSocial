# Everyday workspace UX verification

Baseline: r333. Only app presentation and wayfinding changed. The public marketing site, Calendar interior, API, storage, permissions and provider behavior are unchanged.

| Flow | Before | Evidence |
|---|---|---|
| Overview → Queue | Dated work competed with undated drafts; the summary could read as transport confirmation; full row actions were repeated. | Dated Ready/Review rises first. Personal opens a matching saved post and refuses to assume another tab's version. Dated Team handoff is isolated to the intended workspace/date/network/status in a disposable SQLite check at 320 and 1440px, including reload. |
| Mobile More | At 320×620, Settings was selected below the fold with no visible current location. | The heading gives the current route and the current row comes into view. Test covers Escape, focus, Back/Forward and Connections under the existing Accounts destination at 320 and 390px. |
| Accounts → Connections | Account records used separate card chrome; narrow connection controls competed with identity text. | Flat records keep notes and actions. At 320, 390, 768 and 1440px, same-handle accounts resolve to the exact platform and handle; filtered return and owner/viewer access still work. |

Reproduce with `CHROMIUM_PATH=/path/to/chromium` and `scripts/qa_workspace_views.py`, `scripts/qa_overview_team_queue.py`, `scripts/qa_mobile_navigation.py` and `scripts/qa_accounts_connection_details.py`. All account and workspace records used for QA are synthetic. No real provider was contacted; this is not live sync, messaging, scheduling, or account approval certification.
