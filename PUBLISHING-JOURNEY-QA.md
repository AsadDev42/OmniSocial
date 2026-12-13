# Publishing journey: QA and release gates

**User outcome:** Prepare a post, identify the exact destination, publish through the right path, and see what actually happened. Approving a post does not prove delivery.

| Step | Verdict | Evidence |
| --- | --- | --- |
| Write, assign and reload a draft | Done locally | Browser tests create a teammate from the editor and verify the draft and assignment after reload. |
| Prepare a manual post | Done locally | Ready cards identify manual delivery. Caption and first comment copy separately. Open account appears only with a matching saved account that has a profile link. |
| Record a manually published post | Done locally | Confirmation distinguishes recording a status from sending a post. A published post entered without an explicit time no longer reverts to Draft on reload before the default posting hour. No real post was sent. |
| Approve a workspace post | Partial | Local backend tests exercise roles and status transitions. No hosted team or real invitation was verified. |
| Publish after sending a provider request | Partial | The adapter records the handoff before calling the provider. Timeout, unclear response, or restart after the handoff holds the original post for review instead of resending it. The queue shows **Delivery unconfirmed** and the retry endpoint returns a conflict. Exercised with fixtures, not with a real provider account. |
| Verify provider status, account identity and actual destination | Missing for release | The real provider and destination must be checked on an authorized test account. For unconfirmed delivery, check BulkPublish and the social account using the provider ID; do not create another submission until delivery is ruled out. Automated reconciliation is not implemented. |

## What competitors make clear

| Source | Pattern worth keeping |
| --- | --- |
| [Buffer](https://support.buffer.com/en-us/articles/how-to-use-the-all-channels-view-in-buffer-oqqE4Sdf3T) | Separate Draft, Approval, Scheduled and Sent views. |
| [Hootsuite](https://help.hootsuite.com/s/article/troubleshoot-failure) | Give the reason for failure and a step the operator can take. |
| [Sprout Social](https://support.sproutsocial.com/hc/en-us/articles/205974715-Message-Approval-Workflows) | Assign approval to the relevant groups and profiles. |
| [Later](https://help.later.com/en/articles/14682177) | Distinguish automatic publishing from a manual notification handoff. |
| [Planable](https://help.planable.io/hc/en-us/articles/21715307378204-Schedule-posts-automatically-on-Approval) | Approval produces a scheduled post only when the scheduling behavior is enabled and the post qualifies. |
| [SocialBee](https://help.socialbee.com/hc/en-us/articles/29979231388823-Posting-Errors-Explained) | Explain failure before offering retry. |
| [Metricool](https://help.metricool.com/post-stays-pending-or-publishes-late-what-to-check-r58fq) | Separate pending, publishing and published. |
| [Agorapulse](https://support.agorapulse.com/en/articles/10184307-how-to-view-a-published-or-failed-post) | Link to actual publication when available; distinguish it from a failed attempt. |
| [Sendible](https://support.sendible.com/hc/en-us/articles/208052606-Overview-of-the-calendar) | Make schedule and delivery states filterable in the calendar. |
| [Loomly](https://loomly.zendesk.com/hc/en-us/articles/39081998474267-Why-is-my-post-in-the-Passed-status) | Approved does not imply scheduled; show a missed action instead of claiming delivery. |

Reproduce with `python scripts/qa_user_journeys.py` and `env -u NODE_USE_ENV_PROXY npm test --prefix backend` in environments that route IPv6 loopback through a proxy. The latter verifies local API behavior and provider fixtures only.

## Workspace navigation

- **Publish:** Overview, Create post, Queue and Calendar. The search opens the actual post editor, not a result placeholder.
- **Audience:** Outreach and WhatsApp. WhatsApp is also a first-level mobile shortcut. It opens the real OmniSocial setup/status section, without implying that a WhatsApp provider is connected.
- **Channels:** Accounts and Analytics. Connection management lives inside Accounts rather than occupying another sidebar slot; the old deep link still works.
- **Workspace:** Team, Library and Settings. Secondary destinations and Calendar remain reachable on mobile via More.
- The header uses the shared graphite surfaces and a violet selection/focus accent. Keyboard search, active navigation and screen-reader labels are part of the acceptance check.

## Sequential audit, Pass 01: first use

- Added account setup directly beside the Composer account picker. The saved account is selected without leaving the draft. Built-in examples are labeled as starter accounts, not provider connections.
- For destinations that cannot be derived from a handle, such as some Facebook Pages, account creation accepts an optional exact HTTPS profile link. The manual queue does not guess a destination when one is missing.
- The first-run checklist says **Plan a post** and distinguishes a ready draft from automatic delivery.
- The WhatsApp status check reports an unavailable service before looking at its live/test mode. A loopback address is labeled **Open local dashboard**. This checks the treatment of a readiness response, not operation of a live service.

## Sequential audit, Pass 02: saved account lifecycle

- Renaming or removing an account no longer switches an in-progress or saved draft to a different destination. The original handle is visibly unavailable, and making the draft ready requires an explicit selection.
- Renaming only the display name keeps the exact stored profile URL. Account editing now also accepts a replacement URL. Changing the handle does not carry the old destination URL to the new handle by default.
- Removing the last saved account leaves the list empty after reload. The composer does not choose a starter destination on that empty list.
- Verified locally in Chromium with fictional handles and without contacting any social platform. Re-run with `python scripts/qa_account_lifecycle.py`.

## Sequential audit, Pass 03: account identity and connection setup

- **Connected** means the signed-in workspace reports a confirmed connection for that platform and handle. In browser-only mode, **Marked locally** is separate in Connections, Accounts filters, and the composer. Local marks do not navigate to a provider, finish the connect step, or carry provider status into browser storage.
- Facebook Groups are **Manual only**, without a dead-end connection button. The server setup actions scroll to the actual Settings form and focus its first field when signed out.
- A server rejection retains the original account and shows which exact handle and platform to reconnect and verify. Verified in Chromium at desktop/mobile sizes, plus a synthetic server-response fixture. No provider account was contacted.
- Live provider verification and scheduler destination binding are not certified. In source review, a verifier may omit account identity and the scheduler may accept a single channel without a handle. Before production release, validate real provider response contracts and require an exact verified identity or channel binding, with legacy and reconnect coverage. [BulkPublish channel documentation](https://help.bulkpublish.com/hc/bulkpublish/en/categories/channels) · [BulkPublish REST API](https://www.bulkpublish.com/integrations/rest-api/)

## Sequential audit, Pass 04: reconnect and disconnect

- Opening Connections directly now shows saved accounts immediately, including an intentionally empty list.
- An expiring connection or an unfinished attempt offers **Reconnect** on the actual account. That action uses the row's exact handle instead of asking users to type it again. Cancellation and rejection leave the working connection in place.
- A denied disconnect tells users who can manage the connection without displaying untranslated server text. A confirmed disconnect is a server operation, independent of browser-local marks.
- Chromium at 390 and 1440 pixels checked the local flow and synthetic server responses for cancellation, rejected reconnect, denied and confirmed exact-account disconnect, and a delayed response from a previous workspace. No provider account was contacted, and this does not verify token revocation or live reconnect.

## Sequential audit, Pass 05: draft persistence

- Draft autosave shows the time of the last successful write, not the current time. A storage error leaves the latest text on screen, keeps the previous saved copy and tells users not to reload or close the tab before copying their work.
- Opening and canceling an edit of an unrelated queued post restores the complete draft, including a local file in the same tab. Local file bytes are not persisted in the browser draft; the composer explains that limitation before and after reload. Media links do persist.
- Calendar asks before applying a different date to an existing draft. **Discard draft** requires confirmation and does not affect any queued post.
- Chromium 390/1440 checks cover draft fields, navigation, reload, cancel, a failed write, valid update and tab-only attachment restoration. No hosted persistence or provider actions were tested.

## Sequential audit, Pass 06: keyboard-only Composer

- Expanding the platform list focuses the first newly revealed choice. Selected platform and cross-post chips retain keyboard focus when their buttons are redrawn. Canceling an edit returns focus to the restored caption.
- Form errors are linked to the actual invalid field, and an earlier error is removed when that field changes or a time suggestion corrects it. Confirming draft discard starts on **Cancel**; Escape preserves the draft.
- Keyboard-only navigation in Chromium at 390/1440 exercised Tab, Shift+Tab, Space, Escape, and the command palette, saved one Ready post to the expected account, and left existing queue records untouched on cancel. This is not a full screen-reader or browser compatibility certification.
- Reference: [W3C modal dialog guidance](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) and [WCAG focus order](https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html).

## Sequential audit, Pass 07: media validation and manual handoff

- A new local file replaces the previous attachment only after the browser can read and preview it. Damaged, unsupported or oversized files leave the previous file and draft untouched. Local files show a name or type instead of raw data, have a Remove media action, and can be downloaded from the saved personal queue for manual publishing.
- Explicit HTTPS previews now show an error and a retry on failure. Supported local videos have playback controls. Media saved to a personal queued post stays in that browser; local files on an unsaved draft still require reattachment after reload.
- Chromium 390/1440 checked valid PNG and WebM fixtures, damaged and oversized file refusal, working and missing HTTPS fixtures, exact bytes downloaded after reloading the queue, and team-mode refusal of a local file before a synthetic workspace write. No live provider upload or format guarantee.

## Sequential audit, Pass 08: caption and first-comment boundaries

- X captions now use the published weighted rules via the pinned twitter-text parser. The same bundled parser is used by the web app, HTTP API, MCP and scheduler. In tests, 141 emoji exceeded 280, while 256 ASCII characters, a space and a long valid URL fit exactly. The weighted preview keeps the link intact; this is not a live publish test or a guarantee of account-specific limits.
- Other caption counts and first-comment limits are OmniSocial checks, not live provider approvals. The first-comment field and preview show when text is over the app limit or the preview excerpt is shortened.
- Bulk status changes explain why selected posts were skipped, even when none changed. Browser checks at 390/1440 verify the same post stays editable as a draft, a corrected first comment can move it to Ready, and no extra post is created. See [X character-count documentation](https://docs.x.com/fundamentals/counting-characters) and [twitter-text source](https://github.com/twitter/twitter-text).

## Sequential audit, Pass 09: platform caption variants

- LinkedIn Profile and LinkedIn Page now have separate caption fields. Editing one no longer overwrites the other. A Page without its own caption inherits the Profile caption; if neither is set it uses the main caption. Preview, limit checks and Queue/Copy resolve this in the same order.
- X explicitly uses the full main caption when its variant is blank. Switching preview platforms shows which caption is displayed and which destination stays selected for the queue.
- Chromium 390/1440 checks exercise draft reload, weighted X URLs, exact queue/clipboard output, Profile and Page edits, cancel, and Page inheritance. A local API test also covers blank Page fallback. No provider was contacted.

## Sequential audit, Pass 10: cross-post destinations

- Each selected platform has its own explicit account picker. Selections persist in the local draft. If an account is missing or a Ready caption exceeds its limit, the composer shows the reason and asks before saving only the eligible posts. It never substitutes a placeholder, an old preference, or the primary account.
- Side posts retain the original main caption and their own resolved override, schedule, status and assignee. The same post at the same time on the same account is skipped; a different time is distinct. A failed write keeps the form and all selected accounts. Side Drafts may retain an over-limit main caption for editing.
- Facebook Groups are manual; WhatsApp messages are not generic posts. Team and historical Posted records use one account at a time. Existing side selections must be explicitly excluded before such a save; canceling leaves them intact.
- Chromium 390/1440 checked explicit accounts, missing and over-limit targets, save failure, duplicate time, reload and Posted behavior, plus a synthetic team permission and one-account save. No live publishing or hosted multi-account writes were tested.

## Sequential audit, Pass 11: review handoff

- Personal review is explicitly browser-local and does not notify a reviewer. Team review uses **Submit for review** and explains that admins and owners find the post in the workspace queue. Named local assignees remain device-only; this is not a hosted reviewer assignment or notification.
- A successful review save offers **Open post** for that exact record. Team editors see that review is waiting for an admin or owner; the review-row status transition is blocked before a request. A reviewer can open the exact team post for review from the queue.
- Chromium at 390 and 1440 tested local review and draft restoration, plus submission and editing in a synthetic editor session and opening the same revised record in a second reviewer session. No actual hosted review, alert or publishing action was performed. Owner approval decisions are tested separately.

## Sequential audit, Pass 12: internal review decisions

- Workspace owners and admins now have explicit **Approve** and **Request changes** actions on review cards. Approve confirms the exact destination and schedule, requires the saved account, date and time, and marks the post Ready, not Posted. A time that has passed is called out before confirmation.
- Request changes records a short feedback note on the same post, moves it to Draft, and includes the decision in workspace history. It does not send a notification. The review decision is applied once on the server; another click or retry cannot add a second approval for the same review state.
- Composer now asks for confirmation before recording a new Posted status. Browser tests used synthetic owner/admin sessions for failure, retry, feedback and Posted confirmation; a real local API test verified the database state and audit record. No live provider delivery was performed.

## Sequential audit, Pass 13: workspace roles

- Role-sensitive controls use the exact workspace. Rename/delete and role changes are owner-only; eligible member management and Connections are available to admins and owners. Admins cannot remove peer admins from this interface.
- Editors can edit their own work and submit it for review, not approve or mark it Posted. Viewers and editors looking at peer-authored posts get a read-only detail or copy action, not an editable composer or mutation menu. This does not change personal draft permissions.
- The authenticated post-list response supplies the viewer identity for authorship checks. Server reads of shared posts and publishing records require active membership; frontend controls do not replace server enforcement.
- Chromium synthetic read-only fixtures exercised four roles in two workspaces at both 390 and 1440 pixels. No real workspace account, provider, or destructive action was used.

## Sequential audit, Pass 14: client review links

- The app confirms the post, 14-day lifetime, and link permissions before creating a client review link. The new link is revealed once with a copy button. No recipient is contacted. New links created in the app record feedback but cannot schedule or publish a post; the workspace approval flow remains separate.
- A client can see the exact effective caption, first comment, media link, schedule and current queue status. A change request needs a reason. Review actions explain their effect, including additional confirmation for older links that can change status and may make an overdue post due.
- Expired or revoked links expose only Close and a recovery instruction; no stale controls. The owner’s list distinguishes client feedback from current queue status and does not retain the raw link.
- Chromium 390/1440 and a local API test exercised synthetic authorization, consent, feedback-only approval, revision notes, and revocation. No messages, real client reviews, provider sends or deployed changes were made.

## Sequential audit, Pass 15: month calendar

- Phone month cells show a readable date and count instead of clipped post titles and buttons. Tap a populated date to see that day in the queue, or an empty date to plan a post. Desktop still shows up to three posts and a short, date-specific overflow control.
- The exact date and workspace are visible above Queue results even when phone filters are collapsed. Clearing the date leaves the chosen workspace intact.
- A new draft started in a writable workspace’s calendar uses that workspace. A read-only or unavailable workspace no longer sends a user into Personal without notice. An existing draft keeps its workspace and requires confirmation before changing its date.
- Chromium at 390/1440 verified year-boundary navigation, scoped counts, exact post reopening, and date changes; writable workspace handoff used a synthetic signed-in session. No provider or production action.

## Sequential audit, Pass 16: week calendar and date moves

- Week navigation uses English controls, includes both years when a week crosses New Year, and shows weekday names in phone rows as well as accessible date labels.
- Dragging a personal local post changes its date only, never its status, account or time. Moving a Ready post into the past confirms that it becomes due immediately; cancel is safe, and a completed move can be undone. Published and server-backed posts are not draggable. Opening the exact post remains the keyboard and touch alternative.
- Choosing an open slot also keeps the selected status. Correcting a recorded publication date or time asks for confirmation and adds a history entry without republishing.
- Chromium 390/1440 tested scoped week overflow, exact post opening, date editing and history confirmation. Desktop also tested drag, cancellation and undo. No provider or hosted deployment was involved.

### Pass 17 — Queue filters and pagination

**Verified locally:** Chromium at 390 and 1440 px against 224 fictional posts, plus 439/439 backend suite tests. All seven filters intersected correctly. Clearing the Calendar date preserved other filters; clearing all filters preserved sort. Status totals now reflect the other active filters, and the queue reports rendered and matching counts correctly, including the exact remaining page size. The clear action and summary remain visible when the phone controls collapse. The global stop-repeating control is only offered in the unscoped repeating view; confirmation was canceled without modifying any post. Canceling Edit preserved the selected post, query and sort. See `scripts/qa_queue_filters.py`. No hosted provider, external post or live release was tested.

### Pass 18 — Queue bulk actions

**Verified locally:** Chromium at 320, 390 and 1440 px, plus 439/439 backend suite tests. Selection remains explicit when a filter hides rows, and deselecting hidden rows returns keyboard focus to the selected row. Bulk Copy includes each account, the effective platform caption and the entire first comment. Bulk Ready skips missing or removed accounts and overdue posts, with actionable reasons. Bulk Delete names hidden rows and exclusions, starts on Cancel, leaves Team and synced records untouched, and restores deleted local records via Undo. See `scripts/qa_bulk_queue.py`. Tests used fictional data; no actual provider account, hosted mutation or publication was attempted.

### Pass 19 — Manual publishing records

**Local scope:** Ready personal posts use the saved destination even after a cold Queue load or after signing in without syncing the post. Recognizable Instagram, X, TikTok and Threads profile links must match the handle; an opaque link on another platform is not proof of provider identity. Caption, first comment and media are available separately. Queue records local publication only after confirmation, excludes unavailable destinations and future posts, and labels the record distinctly from provider delivery. Bulk recording applies only to eligible Ready personal posts, discloses excluded and hidden rows, defaults to Cancel and supports Undo without overwriting subsequent edits. Chromium checks at 390 and 1440 px used fictional accounts. No external destination was opened and no actual delivery was tested. See `scripts/qa_manual_publication.py`.

### Pass 20 — Delivery unconfirmed and retry

**Verified with fixtures:** The API reports delivery holds during an in-flight handoff and after a timeout or restart. The exact Queue record links to its delivery activity, which labels the displayed caption and account as the *current saved post*, not evidence of what was submitted. A held attempt cannot be retried or changed to Posted through the normal editor. The server offers Retry only for the latest eligible failure, to a role allowed to retry it; the prompt defaults to Cancel. Chromium at 390 and 1440 px and 440/440 local backend tests passed. No provider was contacted. A hold still requires checking the original provider record; this pass does not supply live reconciliation or proof of delivery.

### Pass 21 — Scheduling and time zones

Ready posts show their chosen time zone and UTC offset, and date-only Ready posts disclose and save the 09:00 default. Calendar dates follow each post's zone; the Today highlight uses Karachi time. The next-slot suggestion compares actual instants across time zones for the same platform and account. New skipped or repeated local times must be corrected before saving as Ready; users can enter UTC to choose an exact occurrence. Historical ambiguous Ready rows are flagged for review and excluded from automatic due selection rather than sent at a guessed time. Drafts keep their entered values. The two-transition rule follows the [TC39 distinction between skipped and repeated local times](https://tc39.es/proposal-temporal/docs/timezone.html). Chromium and local Node fixtures exercised New York, London, Karachi and a Los Angeles browser timezone; no provider delivery was tested. See `scripts/qa_schedule_timezones.py`.

### Pass 22 — Repeat drafts and scope

Repeat controls specify Draft and distinguish local publication records from a server confirmation. The 7/14/30-day interval starts at the publication day in its selected time zone. A manual repeat creates one draft within the source's local, Personal server, or workspace scope. The server and scheduler reuse an identical draft in that scope; different destinations or content are not collapsed. Bulk Stop affects only browser-local posts and discloses that limit. Individual Stop persists for its exact post and retains existing drafts. Browser fixtures covered 390 and 1440 px, year rollover, impossible DST time, manual Undo, Team and Personal server scope; the SQLite suite includes isolated scheduler dedup and exact day confirmation. No external service was contacted. The action does not schedule an automatic repeating send. See `scripts/qa_repeat_drafts.py`.

### Pass 23 — Workspace invitations

Invitations create a shareable link and do not send email. Replacing a pending link is explicit and revokes the prior link. The member list supplies a non-secret revision; copy rechecks the invited row and its current revision for this workspace, account and server. The raw link is never rendered in the page or status region. An incoming link stays in the current tab for up to 30 minutes across a reload, displays its intended server and signed-in email, and is cleared after acceptance or dismissal. Its actual server expiry remains seven days. At 390 and 1440 px, two fictional accounts used an isolated SQLite-backed server to verify replacement, exact roles across two workspaces, wrong-account/used/canceled rejection, and no mobile overflow. No mail or public invitation was sent. The new invite revision column requires the accompanying database migration. See `scripts/qa_invite_server.cjs` and `scripts/qa_invitation_journey.py`.

### Pass 24 — Local and workspace assignment

The Personal picker uses device-only assignees; a workspace picker uses active members of the selected workspace who can work on posts. Pending invitations and viewers cannot be assigned. The shared assignment persists on the server, appears on another member's browser, and is discoverable under Assigned to me. An assigned editor can edit a draft, not approve it or change the assignment; cross-workspace moves clear the old assignment and a member's loss of edit access clears it too. No notification is sent. Chromium at 390 and 1440 px verified first-use local assignment, filter reload, cross-browser workspace handoff, read-only Viewer, owner reassignment and unassignment. The isolated API additionally tested eligibility and safe cleanup. No providers or recipients were contacted. The assignment column and cleanup trigger require the backend migration. See `scripts/qa_assignment_server.cjs` and `scripts/qa_assignment_journey.py`.

### Pass 25 — Workspace role and access changes

Role changes identify the exact member and workspace, default to Cancel, and explain the assignment, connection and share-link effects of a downgrade. Promoting a co-owner preserves the primary owner; primary transfer is a separate action. Both server and UI guard the final owner. A stale role cannot be overwritten without refreshing, and returning to a team or queue tab refreshes access and persists a valid fallback if the selected workspace was removed. Chromium at 390 and 1440 px on loopback Express/SQLite exercised cancellation, downgrade and reassignment cleanup, exact independent workspace membership, removal, focus refresh, explicit transfer and co-owner departure; the API also verifies the final-owner guard. No external service was contacted. Full signed-out cache privacy remains a later pass. See `scripts/qa_roles_server.cjs` and `scripts/qa_workspace_roles_changes.py`.

### Pass 26 — Outreach reminders and do-not-contact records

Follow-ups show the actual Karachi-local date, with upcoming, due today and overdue distinguished. The first is three days after the recorded message; the second is four days after the recorded first follow-up. Closing a record is distinct from recording an opt-out, and reopening a closed record requires confirmation. A do-not-contact stop is keyed to the normalized brand, applies across sending accounts, survives deleting a contact record, and is restored by JSON backup or CSV (including stops with no history). Removing it is explicit and leaves history closed. The signed-in server holds a separate record and enforces it on active REST/MCP writes; ordinary sync preserves the stop. Chromium 390 and 1440 px verified the local product journey; 447/447 local tests included the isolated server write/sync/stop test. This is a tracker, not an external sending system. No message, provider action or live delivery was tested. See `scripts/qa_outreach_opt_out.py`.

### Pass 27 — Manual Inbox and reply records

DM and comment entries require an explicitly selected receiving account, a sender and a valid received date. Exact account filtering and sync use the receiving account, so two otherwise identical messages do not swap accounts or server IDs. A reply draft can be saved or copied with no change to delivery status. Only explicit confirmation records a reply as sent manually; legacy replies are shown as unverified. Mobile cards and actions wrap at 390 px. Chromium at 390 and 1440 px verified exact clipboard text, cancellation, account separation, reload and delete/Undo. An isolated SQLite regression exercised account-stable sync and reply guards. Inbox is manual only; no provider fetch or message was sent. The backend migration adds message type and a manual-confirmation field. See `scripts/qa_manual_inbox.py`.
