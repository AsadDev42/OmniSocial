# First receiving account from Manual inbox

On main #45, a fresh operator could enter a message but Save focused an empty account list. “Manage receiving accounts” opened a different screen, asked for the platform again and did not return after Save. Browser Back recovered the temporary form but did not select the new account.

The inbox now offers Add receiving account in place. It uses the selected network, shares the normal local account dialog and validation, and selects that exact account without logging or sending the message. No OAuth, backend, Calendar or logo changes. Accounts that already exist can still be managed from Social accounts.

- Red confirmed with the checkout before the fix.
- Chromium 320/390/1440: stay on Inbox, cancel no write, keep sender/message/type/date, reject duplicate and stale capture/workspace/account state, preserve a newer account from another tab, save manually and reopen the exact message after reload. The reader can save an unsent reply draft.
- UI/UX Pro Max: empty-state action and preserve input after failed submit. Existing buttons/dialog/tokens retained.
- Tests are browser-local with fictional data; external requests are blocked. No hosted/provider verification or publication.
