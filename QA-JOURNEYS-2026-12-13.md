# OmniSocial QA: user journeys and release checks

This is the active English QA record for the redevelopment in [draft PR #1](https://github.com/AsadDev42/OmniSocial/pull/1). The public Pages version and this draft are different. A passing local test is not a production launch approval.

Each pass started from the previous verified draft. The review followed the task from entry to a visible result, then checked what persisted or could not be verified. All test accounts, posts and brand records were synthetic.

| Pass | Journey | Verified result or limit |
| --- | --- | --- |
| 01 | First use | Tested adding a record and starting with empty data. |
| 02 | Account lifecycle | Checked adding, editing and identifying the selected account. |
| 03 | Connection identity | Distinguished local markers from provider identity; live identity was not verified. |
| 04 | Reconnect and disconnect | Checked exact account selection and cancellation. |
| 05 | Draft persistence | Verified supported draft fields reopen in the same browser. |
| 06 | Composer keyboard | Checked focus, form interactions and errors. |
| 07 | Media | Checked device attachment states and external preview consent. |
| 08 | Caption and comment limits | Checked X-weighted text and first-comment limits. |
| 09 | Platform variants | Checked which caption applies when platform variants are present or absent. |
| 10 | Cross-post | Checked explicit destinations and account choices. |
| 11 | Review handoff | Checked the submission and waiting states. |
| 12 | Owner approval | Checked approval decisions separately from publication. |
| 13 | Roles | Checked owner, editor and viewer behavior using local server fixtures. |
| 14 | Client review | Feedback-only links do not by themselves approve or publish posts. |
| 15 | Month calendar | Checked exact date selection and posts on crowded days. |
| 16 | Week calendar | Checked moves and preserved status. |
| 17 | Queue filters | Checked intersecting filters, counts and showing more results. |
| 18 | Bulk actions | Checked eligible records, cancellation and scoped Undo. |
| 19 | Manual publication | Confirmed manual record requirements and exact account handoff. |
| 20 | Uncertain delivery | Kept uncertain deliveries out of automatic retry; no actual receipt was tested. |
| 21 | Time zones | Checked Karachi, London and New York, including ambiguous and nonexistent local times. |
| 22 | Recurring drafts | Checked repeat periods and prevented duplicate copies. |
| 23 | Invitations | Checked current, canceled, replaced and used links in two browser sizes; no email sent. |
| 24 | Assignment | Checked cross-session workspace assignment and role restrictions on a local server. |
| 25 | Role changes | Checked access refresh, warnings, and owner transfer. |
| 26 | Outreach follow-ups | Checked due dates and opt-outs visible across sender accounts. No outreach sent. |
| 27 | Manual inbox | Checked account, message type, saved replies and explicit external-send records. No replies sent. |
| 28 | WhatsApp readiness | Checked test mode and status messages; a healthy companion does not verify delivery. |
| 29 | Analytics entry | Kept an unknown metric distinct from zero and tied records to the selected account. |
| 30 | Analytics exports | Checked filters, order, encoding, empty results and scoped server export. |
| 31 | Library and links | Checked saved multiline captions, tag dedupe, search, HTTPS bookmarks and Undo. |
| 32 | Post and outreach CSV | Excludes Team posts; importing never schedules or marks a post as Posted. |
| 33 | JSON backup | Checked Personal drafts, attachments and category-specific restore without importing server identity. |
| 34 | Sync conflict | Checked two browsers with real local API responses, preservation, backup and explicit replacement. |
| 35 | Storage failure | Checked rollback, retryable Undo and complete recovery from an interrupted save. |
| 36 | Mobile navigation | Checked Back/Forward, More, deep-linked Settings and exact search from 320px to 1440px. |
| 37 | Accessibility | Checked keyboard routes, dialog focus, sampled contrast and reduced motion; CSS reflow is not native browser zoom or a screen-reader certification. |
| 38 | Session privacy | Checked sign-out, account switch, another tab and revoked sessions, and prevented Team caching across sessions. |
| 39 | Website and docs | Checked nine canonical public pages on the Pages-style mount and clarified what requires a server or provider. |
| 40 | Final release candidate | Completed: reran the candidate suite and browser journeys; repaired and retested authenticated same-tab Team draft recovery. |

## Evidence and release limits

- The release candidate passed all 450 tests in `npm test --prefix backend` and 19 Chromium regression scripts. The nine marketing/help/legal pages were checked at 390px and 1440px, with targeted shell and keyboard checks down to 320px. `scripts/qa_release_candidate.py` exercised a real loopback Pages-style mount, installed the service worker and verified that 28 shell files allowed the app and home page to reopen offline. The app draft and edited post persisted, filtered CSV included only the matching row, and Personal backup contained the exact result.
- The local backend is Express and SQLite. It permits meaningful multi-session and role tests but does not establish real hosted behavior. Final regression caught the privacy fix preventing Team draft recovery on reload. The current draft restores a Team draft only in its tab after the same editable membership is confirmed; sign-out removes it. Assignment and session privacy reruns passed at 390px and 1440px.
- Real provider account identity and social publishing, live WhatsApp delivery, recovery email, production data migrations, and browser/assistive-technology coverage outside the tested Chromium journeys remain unverified.
- Do not describe the public Pages app as an automatically publishing service or a hosted team backend.

Accessibility references: [WCAG 2.2](https://www.w3.org/TR/WCAG22/) and [WAI-ARIA combobox guidance](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/).
