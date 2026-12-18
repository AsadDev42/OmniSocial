# Owner journeys

## Everyday navigation

Open Compose, enter a caption, choose Preview, then use workspace search for Write caption. Confirm the text remains. In Contacts, find a formatted phone number, open the record and return to the selected item with the filter intact.

Use these from a clean account and independent second session. Each arrow has to carry the same identity and state. If the job cannot finish, test and document the exact stop with an actionable next option.

- **Publish:** Accounts → choose supported platform → add or connect verified account → New post → upload/link → preview each selected destination → validate media and platform requirements → Save draft / Submit for approval / Schedule → reopen from Queue and Calendar after reload → verify individual delivery, not merely Ready. Failed or uncertain destinations must never turn green automatically.
- **Invite:** Team → invite exact email and choose a role → recipient opens in separate session → signs in or receives a clear path to register/contact owner → accepts once → sees only allowed workspace → receives task/approval action → owner can replace/cancel/remove, with audit. Local assignee is not an invitation.
- **Respond:** Inbox → choose workspace/channel → receive deduplicated message → open full thread → assign → authorized operator replies as account → delivery or actionable failure → review/handoff → close/reopen. Start with WhatsApp; if free-form reply isn't allowed, expose an eligible template path. Manual takeover stops auto-replies until explicitly resumed in the target product.
- **Measure:** Analytics → choose exact account/range → see source, date and missing-data states → refresh → see chart and table change together → export the same scoped numbers. Keep manual figures distinct from live figures.
- **Discover competitors:** Verified connection → infer editable market/category/locale → collect approved public candidates → show why each matches and allow accept/exclude/add → compare same channel/date range → cite source/date/sample size → turn a suggestion into a draft or experiment. Empty or rate-limited results must be honest and permit manual add. Use channel-public metrics for side-by-side comparisons; never treat missing as zero or equate private reach to public interactions.
- **Build and capture:** Sites → choose Funnel or Website → add steps/pages, navigation/form → preview mobile and desktop → submit synthetic lead → find it in Contacts → review and publish an immutable version to a verified domain → observe attributed conversions or restore previous version. Custom code previews run isolated from workspace credentials, cannot silently publish, and have a safe way back to the visual builder.
- **Run ads:** Campaign → choose provider/ad account → pick objective, landing page, creative, budget/timezone → preview and approve → publish only within approved spend → show provider review/active/failure honestly → pause and attribute conversion. A preview never spends.
- **Use a voice/DM agent:** Connect a channel or phone number → choose scope, identity disclosure, knowledge and human escalation → test without reaching real customers → choose suggestive/approved auto mode → use consent and opt-out gates before eligible outbound activity → show thread/call outcome and audit. Human takeover has priority, and no voice cloning is assumed.

## 2026-12-15 — entry and navigation

1. A fresh data route shows Connect your accounts. Sign in or create account opens Settings. After successful setup authentication, Connections offers optional role, topic and channel preferences. Local planner is a separate browser-only path. Existing local records remain available.
2. Daily work groups Overview, Compose, Queue, Calendar and Library. Conversations groups Manual Inbox, Contacts, Outreach and WhatsApp. Growth groups Analytics, Competitors, Campaigns & AI and Sites & Funnels. Workspace contains Accounts, Team and Settings. Connections remains inside Accounts.
3. On phones use Overview, Compose, Queue, Calendar or More. More follows desktop groups and excludes direct destinations. Open Calendar, then Settings, then Back. Calendar must be active even after reload.
4. Settings owns sign-in and sync, notifications, queue slots, personal backup, restore and deletion. Library owns reusable content, saved media, links and CSV tools. Profile links to the backup section. Profile also owns theme, shortcuts and support links.
5. Still to test with provider credentials: sign-in to connection, loss of the last channel, joining an invited workspace, role changes and provider delivery.

## 2026-12-15 — publishing journey

In Compose choose the platform and account first. Write a caption, compare the main preview, set a date and time, and save a draft. Reload Queue and open Calendar. Desktop opens a post directly. On phones select the date count and edit from the scoped Queue. After saving verify one post retains the same ID, date and time.
Dec 15. Register through Settings, open Connections, choose a platform and enter its handle. Confirm at the provider and return for verification. A confirmed row exposes Overview and an optional Team link for managers. Accounts includes server-only rows and a confirmed count. Removing the last connection restores the setup prompt for signed-in users.
Queue, Dec 15. For a personal draft under a signed-in session, move Draft to Review to Ready with the confirmed account. Reload, select the post, move it back to Draft and bulk mark Ready. A disconnected or different workspace handle must not qualify. Signing out retains the existing personal draft on this device.
Dec 15. Team shows shared workspace access before local assignments. An owner creates an invitation and copies the link from the member row. The guest confirms the server, registers or signs in, returns to Team and explicitly selects Join workspace. Role changes take effect when the guest reloads.
Dec 15. In a shared workspace select a destination before submitting for review. The owner can request changes with a note, the editor resubmits from Queue, and the owner approves. Both see one Ready post after reload. Incomplete posts can remain drafts. Queue and Compose require a destination to submit.
Dec 15. A workspace manager opens Queue, chooses More and Share with client, confirms feedback-only access, then copies the one-time link. A guest can comment or approve without login. The manager still decides queue readiness. Revoke a link from Queue. If it expires during review, the next server check clears the post and asks for a new link.

**Start a Team draft from Queue.** Join and activate the workspace, filter Queue to that Team, and choose New post. The destination carries into Compose, but the account, schedule and assignee remain choices. A separate Personal or other workspace draft stays in its own scope. After the Editor submits, an Admin can approve the exact post to Ready without publishing it. [Fresh invite and review evidence](QA-FRESH-WORKSPACE-REVIEW-HANDOFF.md).

**Plan another post for a Calendar day.** Open a populated date → Queue → New post. Compose keeps the selected day. If a draft or edit is open, read the confirmation before using its date; an existing draft stays in its own workspace. The day is not inferred from a previously cleared filter. [QA evidence](QA-QUEUE-DAY-COMPOSE.md).

### PR #5 continuation: selection and recovery
- Analytics: enter via the explicit local planner when signed out; choose an account by card or comparison row; keyboard selection stays on that control when results repaint. Record and export from the existing Analytics screen. Keep horizontal scrolling inside the comparison table, not the workspace.
- Contacts: set stage or search → select from matching contacts only → clear filters to restore all records. A no-match result shows no editable contact.
- WhatsApp local mode: open a thread → write → Save draft → reopen that same thread to resume. A different conversation starts with its own draft or a blank form. Saving does not add a timeline message or trigger delivery. If browser storage blocks the write, the editor keeps the unsaved text and prompts you to retry or copy it before leaving; the previous saved draft is unchanged.
- Anonymous client review: open link → if retrieval fails temporarily, retry without showing decision controls → record feedback → if refresh then fails, show that the submitted decision was saved instead of asking for a second submission. Expired/revoked links still show no post.

### PR #5 continuation: reuse and local-only drafts
- Library → Use in Compose: if there is already an attachment, confirm replacement; cancel keeps the original and remains in Library. Confirm replaces the attachment, not the caption. A stored local file can be restored in the same browser.
- Outreach → Manual Inbox: recording that a reply was already sent does not reopen a closed record. The Closed filter still shows it after reload; only explicit Reopen changes its state. This log never sends a message.
- Campaigns → AI DM assistant: built-in rules make no model request; Ollama is optional and loopback only after opt-out and escalation checks. Keyed cloud mode stays unavailable until server-side setup exists. The old browser key container is cleared without reading it; do not enter provider keys in the browser.
- Sites & Funnels: Save version creates the next version number even when the oldest snapshot drops from the 20-item history. Restore keeps the active editor page if it exists in the chosen version. Browser storage failures do not discard current edits or advertise a successful restore.

### PR #5 continuation: explicit write scope and capability boundaries
- Settings → Import backup lists affected module categories. A cross-tab change during confirmation stops the restore before writes. An accepted partial restore only updates the listed core categories and required assignment dependencies.
- Competitors → Create post draft asks before replacing current Compose input. A saved-post edit is protected; observed evidence and illustrative suggestions are distinct. A historical destination is not a saved account.
- Signed-in WhatsApp → Inbox uses the separately authorized WhatsApp companion, not the publishing-account gate. Manual takeover confirmation is required from that companion for the selected thread before reporting success. Local previews cannot change live automation.
- Public website → Platforms shows the 19 supported planning destinations, a genuine Accounts image with synthetic rows, and the separate prerequisites for provider delivery, manual handoff and WhatsApp messaging.
- Public website → Compare → Platforms → Accounts: learn where the product fits before opening it. Source-linked comparisons describe jobs, not quotes or unsupported feature parity.
- Overview → View chart data: each bar/table row keeps the exact account or platform-total scope and the source of its saved analytics record.
- Personal local Carousel → standalone Queue records → reload and edit retains ordered assets and per-destination captions. Linked destination posts can be edited independently. The current server schema cannot carry local multi-slide attachments; the app pauses personal browser sync while such posts are present rather than silently sending or replacing partial records.

### Exact delivery acknowledgement and launch guides
- Scheduler → BulkPublish channel discovery → exact verified ID or explicit provider handle/username → create/submit. A lone platform match, a missing identity, or a display-name-only match stops before submission.
- WhatsApp reply → matching companion receipt → known draft/test, accepted, or delivered/read state. A test reply survives reload as "Test reply (not sent)" and does not count toward live usage. Unconfirmed receipts direct the operator to refresh before retrying.
- Campaigns → AI Agents & MCP → enter the actual local account ID before copying configuration. Public Guides → MCP and automation explains the optional local data server separately from the publishing provider. Changelog reports released browser features and links to the actual merged work.

## First-run accounts and Inbox

A fresh local planner starts with no accounts. After Add account, the saved identity is available in Compose across reload. The direct `#inbox` route opens manual records, with a separate route to WhatsApp. The two sources are not a unified provider inbox. A legacy Carousel without the full asset set cannot use automatic delivery.

Dec 15: Settings backup and restore now disclose that IndexedDB/OPFS originals are excluded; saved previews and links may transfer. Clean-browser restore and cancellation verified at 390/1440. Portable original bytes and hosted multi-device assets remain open.

### Manual Carousel handoff
In Queue, open the saved Carousel media list and get each slide in the displayed order. Downloads and saved links do not change status or contact a publishing provider. If the original is missing, reattach it in Compose; the preview is not a replacement.

### Personal single image handoff

Attach one image in Compose and save to the Personal Queue. Use **Download original image** for the exact file saved by this browser, or **Download preview** for a smaller copy. If the original is unavailable, Queue tells you and still offers the preview. A Library entry can be removed without losing an original attached to a saved post. Settings → Download server data warns before replacing posts with device-only photo references. Neither server sync nor JSON transfers original files. [Verification](QA-PERSONAL-SINGLE-IMAGE-ORIGINAL.md).

### Team Carousel originals

Team Queue → Team carousel media → select PNG/JPEG originals → order → save → reopen from another authorized browser and download. A Viewer can download but not edit. Upload and download never change Draft/Review status.

**Queue time suggestions.** Settings owns the browser default and Personal account overrides. In Composer, choose the account and time zone, then use Next queue time. The result fills date and time only. Team uses the browser default, and this does not send the post or change its approval state.

**Personal posting days.** In Settings → Queue time slots, choose a saved Personal account and select the days the account uses. In Compose, the suggested date follows the draft's time zone. Other accounts keep their own rules; this does not move scheduled posts.

**Different queue times by day.** In a Personal account schedule, select days, then expand Different times by day. A blank field uses the account's usual times. Compose suggests a free time under the draft's own time zone and does not change saved posts or readiness.

**Record competitor evidence.** Add a source URL and the observation date together. The card, comparison evidence, and export distinguish cited manual observations from uncited notes; a cited link is not a verified provider feed.

**Review forms before export.** Sites & Funnels shows how visible forms in each active export variant will behave. Open Project forms, then Edit destination to reach the right page and field. No live submission, deployment, or CRM write is performed by the review.

## Navigation migration boundary
The [current revamp flow sequence](REVAMP-ROADMAP.md) keeps connection ownership, exact post/destination identity, approvals, message receipts, and the Calendar layout stable. Rebuild navigation only against the mapped journeys; keep aliases and back/reload behavior tested.

**WhatsApp reply review.** On an authorized companion conversation, check the verified latest inbound timestamp and draft/send state. When the free-form window is closed or unknown, save a draft; do not offer a bypass. A saved snippet with a template name does not verify Meta approval, opt-in or price. Local previews never send. See [Meta business policy](https://business.whatsapp.com/policy).

**Exchange two draft slots.** In Calendar → feed inspector, choose a future Personal Instagram draft and another eligible draft for the same account and time zone. Confirm both displayed times. The same saved drafts keep their status and media; Queue and Calendar show the swapped times. Cancel, storage failure, stale writes and unsafe schedules change neither. Undo is available only while the saved queue remains unchanged.


## Dec 16 — released browser paths and anti-slop acceptance

- Website → Platforms → choose and preview a posting destination (WhatsApp has a separate messaging route) → open the trial draft → choose browser mode when prompted → save in Compose deliberately. The trial does not connect, send, inherit accounts, or silently replace an existing draft.
- Overview → Record metrics when empty → focus the actual Analytics form → save → Back or reload → Open analytics once a record exists. Reports and CSV must share exact source, date and account.
- Compose → Suggest a posting time → review the chosen zone and instant → accept or cancel → save when ready. Calendar stays independent; Queue only calls a valid Ready posting obligation Overdue.
- Compose → Media Library → Attach, Add slide, or Replace media. Replacing existing work needs confirmation; cancelling preserves it.
- Inbox or Outreach → Save to Contacts → show success only after a durable local save. Retry safely on storage failure; provider messaging is separate.
- Sites preview → edit the preview → Back or Forward returns to the actual neighboring app section. Export behavior is separate.

### WhatsApp phone search

Open WhatsApp and select an inbox. Paste a number with or without spaces, parentheses or hyphens. Clear the query to return to the current triage filter. Country codes are not inferred.

### Find a local test conversation

In WhatsApp, open the local workspace inbox and choose Add test conversation. Enter a formatted test number and a message. The saved conversation opens in All. After reloading and reopening the local inbox, type the digits without separators and press Enter on the result. If saving fails, check browser storage and repeat the prompts.

### Main workspace search and recovery
- Open Search workspace and enter a [task name](MAIN-VERIFICATION.md). Select the section with Enter. Inbox opens the manual log. WhatsApp inbox opens the separate companion route. Search for a saved YouTube title to reopen its draft.
- In Analytics, cancel an account or date change and reopen the picker. Only applied values survive cancellation.
- In Contacts, reload and review newer edits before retrying an interrupted CSV import. In Sites, use Download project ZIP for the full project and Download HTML for the current page.

### White planner and channel estimates

A new visit starts white even with the previous dark preference. A deliberate theme switch or the app's T shortcut persists across pages. The free browser path appears first. Choosing it opens the requested route. Website trial text waits for this decision. The local Overview directs the user to start or resume a post. Connected access retains the server ownership and provider checks.

Pricing opens with one channel and monthly USD estimates. Billing period and channel count affect only the preview. Free opens the planner. The other cards lead to product information. The page creates no payment, entitlement or provider request.

### Buyer journey
The first empty Overview links to the four-step client example. A simulated approval advances the example only. The live editor keeps captions behind a disclosure when starting fresh. The cost worksheet treats unknown fees separately. Published server attempts can show the provider reference in Queue. Held attempts never display a receipt. See BACKEND.md for optional same-origin onboarding and the owner-only test billing workflow.

### Dec 17 — Platform workflow reliability, direct publishing & delivery gates
- **Sites & Funnels rollback:** Save version → reload → Restore recovers the exact sanitized page list (including custom blocks preserved across Link-in-Bio refreshes) and refuses to report success if browser storage fails.
- **Personal backup & sync safety:** Same-tab edits across all modules update the restore baseline so backup round-trips succeed without false conflicts while second-tab edits remain blocked; restored module views repaint immediately. Signing into a different account warns explicitly about browser-only modules during `Download server data`.
- **Notifications, quick-jumps & direct publishing:** Header notifications flag only valid Ready overdue posts and jump directly to the matching Queue row, Campaigns Ads tab, or Contact record. `OmniTasks` quick-jumps resolve Schedule, Competitors Notes, and Campaigns Preview. Workspace owners/admins can connect supported zero-audit direct channels (`POST /api/connections/direct`) and publish due posts via `scheduler.js` without requiring `BULKPUBLISH_API_KEY`. See [`docs/WORKFLOW.md`](../../docs/WORKFLOW.md) for the Git, traceability, and CI workflow SOP.

### Resume a destination before writing

In Personal Compose, intentionally choosing a platform or account makes the selection a working draft before a caption is entered. Overview → Continue draft and reload open that same choice. If the account is removed, keep the exact handle visibly unavailable until the user chooses another. Untouched defaults are not a draft and the choice alone cannot put a post in Queue. [Product QA](QA-COMPOSER-DESTINATION-RECOVERY.md).

## Dec 19 — Owner feedback review

[Review by original feedback line, local checks and remaining release work](FEEDBACK-RECHECK.md).

See [CHANGES.md](../../CHANGES.md) for public bio publishing, social listening, mobile setup, caption checks, report branding and session replies. [Local results and outstanding acceptance](FEEDBACK-RECHECK.md#matrix-follow-up-after-the-new-tools).
