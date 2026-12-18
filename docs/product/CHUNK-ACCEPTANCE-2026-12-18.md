# OmniSocial acceptance sweep: 19 build and redesign chunks

**Latest run:** [r319 evidence for all 19 build/redesign rows](QA-ACCEPTANCE-SWEEP-R319.md), with independently identified hosted and final acceptance gaps.

This is a fresh sweep of chunks 12–30 in the [32-chunk roadmap](OMNISOCIAL-BLUEPRINT.md#exact-roadmap-32-chunks), against published baseline `bd44d1f` (tree `7358a74`) and individually noted follow-up fixes. The 11 planning chunks are complete for this pass. None of the 19 broader acceptance rows is closed by a local or static Pages check alone, and the independent final QA and launch gates are open. No real client, outbound message, provider account mutation, credential, or spend was used.

## Current disposition

| Scope | Verified | Still open |
| --- | --- | --- |
| 1–11: Planning | 11 of 11 mapped | Mapping does not establish competitor feature parity. |
| 12–30: Build and redesign | 19 of 19 have local evidence | 0 of 19 are signed off for full end-to-end acceptance; see the individual gaps below. |
| 31–32: Final gates | Neither closed | Independent final QA and launch remain deferred. Hosted backend and provider checks remain in the [backend handoff](HOSTED-BACKEND-HANDOFF.md). |

## Checks and outstanding acceptance, one row per chunk

| # | What the checked flow proved | What must still be accepted |
|---:|---|---|
| 12 | Exact main to Pages static deployment, shared logo freeze, account catalog and workflow gates. | Confirm production API/worker/persistent storage and backup/rollback on the exact deployed version; Pages is not that backend. |
| 13 | Public CTA → Personal mode → add exact unconnected account → save draft → find it again in Queue after reload (390/1440), plus Calendar/Queue/Compose day and filter handoff. | Complete the end-to-end authenticated creator/editor/admin/guest journey with production permissions and failure recovery; audit all canonical actions. |
| 14 | Accounts → exact Connection detail; Back/reload after switching workspaces restores the current directory, including same-handle fixtures (320/390/1440). | Verify hosted OAuth, permission change, revoked token, reconnect and exact real account. |
| 15 | Browser backup/restore identifies the data affected and rejects concurrent edits without overwriting unrelated data (390/1440); package access/idempotency tests. | Independent hosted role/backup recovery, credential rotation and rollback rehearsal. |
| 16 | WhatsApp readiness, exact workspace identity, verified/unavailable and recovery states in disposable browser/API fixtures, including local and two-service role checks. | A designated real WhatsApp test number with matching hosted workspace and provider identity. |
| 17 | Fixture thread history, deduplication, read-only refresh and workspace boundaries; four two-service role scenarios and two shared-note widths passed. | Real inbound message, thread identity, unread and reopen against an owner-approved hosted test number. |
| 18 | Fixture controls distinguish failed, mismatched, forbidden, simulated and accepted receipts; stable retry key. Two customer-window widths pass without a send. | One authorized test reply, correct reply window/template, exact provider receipt and observed failure recovery. |
| 19 | Companion 247/247 and OmniSocial WhatsApp 9/9 in isolated service fixtures, plus 16 existing behavior browser suites and a separate Companion identity regression. [Local rule preview now yields to takeover on the exact selected fictional conversation](QA-WHATSAPP-LOCAL-RULE-TAKEOVER.md). Rule preview and record-only STOP capture are not delivery. | Hosted rules with opt-in/STOP, human takeover, pause and duplicate handling under a designated test deployment. |
| 20 | 27 focused Node checks plus browser → local API read-only fixtures for Facebook, Instagram Login and linked Instagram (320/390/1440). The manual Inbox reader returns to the correct record after capture (r257). The capture picker now updates when a verified connection arrives without replacing its draft (r259). | Real consent/refresh, authorized inbound and exact provider reply receipt across the intended account types. |
| 21 | Signed browser → local API → isolated public YouTube comments fixture (390/1440); signed route-level Meta comment coverage. | Real eligible owned-post comments, supported network moderation, review operations and actual provider acknowledgments. |
| 22 | 35 focused Analytics API checks; two local Browser → Workspace Analytics API switch/CSV checks. Same-handle channel selection survives report rerenders in 8/8 width/theme cases; switching scope, rebind and disconnect cannot silently retarget. | Real data/metric provenance and account-scoped UI/export agreement with authorized live accounts. The local rebind/disconnect tests do not establish provider credentials or actual sync. |
| 23 | Local scoped exports and dates in the Analytics regression group; 11 local Competitors browser configurations checked cadence, evidence, activity and exact account. Six signed-in Personal report configurations checked exact selected/reset scope and CSV/Markdown/PPTX/XLSX parity. | Dated source-backed competitor suggestions, comparable periods, real read-only ads data and hosted report permissions. |
| 24 | Six browser suites passed (13 viewport cases plus one multi-session carousel run), including Cancel, attachment progress, exact Team video/expiry, Team carousel replacement, and Library media picker. Seven focused local media API checks passed. | Complete native per-format attachment/approval/transport coverage, including supported platform differences and connected large-video delivery. |
| 25 | 30 scheduler recovery API checks and thirteen completed browser recovery combinations, covering exact retry, held/failed/confirmed results, recurrence and Calendar/Queue navigation. | Authorized production worker delivery, exact thread receipts, operational recovery and rollback. Positive held-delivery verification now has an exact Queue action for an authorized operator who has independently checked the original post. Local workflow only; no provider verification or hosted backend deployment was performed. |
| 26 | Ten local Team/client API checks and five browser suites across 11 viewport cases. Invite open/closed and stale revisions at 390/1440; Editor → Admin → version-bound anonymous client review at 320/390/1440; unavailable/revoked/expired recovery at 390/1440. | Hosted member acceptance, real email configuration (without contacting a client), independent client-link staging, and hosted two-person approval. Additional competitor approval workflows are not inferred from the local work. |
| 27 | Private Support with and without a fictional configured operator, reply/close/reopen and read-only history; 320/390/1440. | Hosted operator setup and explicit notification support, plus remaining integration/parity rows, not just Support. |
| 28 | Header 11 checks, short keyboard header four, sidebar six. 64/64 navigation journeys across 320px light touch, 390px dark touch, 843px light keyboard and 1440px dark keyboard. Back/Forward and Settings reload checked with no outside requests. | Full information architecture acceptance, each canonical action/source, independent user sessions and physical-device/accessibility review. |
| 29 | 170/170 responsive checks (17 app routes × five widths × two themes), targeted 40px pointer/44px touch navigation, native selects 5/5, Accounts 6/6 and Queue hierarchy 10/10. These do not exercise every screen state. | Deliberate screen-by-screen acceptance for every tab and error/empty state, across real browsers, devices and assistive technology. |
| 30 | All 13 published sitemap URLs returned 200. All ten marketing pages resolved; 15 unique source links checked without broken anchors/duplicate IDs. Home → Platforms → exact Slack guide → Connections → Settings → Back verified at 320/861/1440 and mobile with JS disabled. The 3D spotlight now changes the existing preview without clearing caption/media/comment, checked by keyboard at 1280 and touch at 390. | Owner design review, a full current visual/copy/SEO acceptance, real-device/browser performance, and proof that advertised connected capabilities work. |

## Fixes shipped after the baseline

- Inbox capture keeps the exact original reader behind it; see [manual Inbox return proof](QA-INBOX-LOG-RETURN.md).
- The homepage spotlight now switches its existing editor in place without clearing the draft. Touch and keyboard were checked using actual software WebGL. Mobile navigation and Overview assertions were brought up to date without loosening their expected targets.
- The Workspace Analytics selector retains the exact connection across report rerenders; a replaced or disconnected selection must be chosen again. Changing the report range does not start a live sync.
- The companion's dark view uses the existing approved dark icon, byte for byte. Four independent local production-build checks passed (320/1440 × light/dark). The companion is separate from Pages and was not deployed by this release.
- A suite run with several simultaneous Chromium jobs hit the MCP fixture's five-second subprocess watchdog and produced an incomplete stream; the exact test passed independently. The fixture now reports a bounded subprocess failure accurately and verifies all nine reply IDs. The full backend suite rerun passed 829/829. Inbox filters and Support retries passed the affected desktop cases without relaxing product assertions.

## How to close the remaining gates

1. Fix concrete local defects first, rerun the exact flow and its neighboring checks, and verify deployed static bytes after merging. Do not turn an unsupported operation into a generic success label.
2. Stand up or identify an authorized **staging** backend with its own database, verified provider test accounts and recipients, no real client data, no existing ready-post backlog, and no outside sends until separately approved. In order: setup/connect, inbound read and reply, analytics, publish and failure recovery. Run role/client-link/backup/scheduler drills with synthetic users there.
3. Repeat the owner-style independent acceptance passes for app, website and the current 32-row scope. Track verified fixes and blockers, finish the requested review programme without reusing historical counts, and only then decide whether the launch gate passes.

### Additional first-run and local rule checks at r262

- [Website draft setup detour](QA-WEBSITE-DRAFT-SETUP-DETOUR.md): six browser cases prove return to the same pending caption/media/comment after inspecting Accounts, including reload, before choosing local mode. No hosted sign-in or provider claim.
- [Discard a local or workspace WhatsApp rule experiment](QA-WHATSAPP-RULE-DISCARD.md): exact saved text and pause state reappear, with no additional write or armed rule. The live WhatsApp automation runner remains open.


### Additional Team/client review checks for row 26

- r263 (`6381b56`): [guest inline note readback](QA-CLIENT-INLINE-REVIEW-HISTORY.md) matches the authorized link and original post version at 320/390/1440. Static Pages verification does not upgrade the backend used by hosted clients.
- Follow-up: [keyboard recovery after a failed review read](QA-CLIENT-INLINE-REVIEW-HISTORY.md#keyboard-recovery-in-review-history) keeps the operator at the same link through retry and real loss of access in the disposable fixture. The hosted and independent acceptance gates in row 26 remain open.

- [Fresh invited Editor to Admin review](QA-FRESH-WORKSPACE-REVIEW-HANDOFF.md): real loopback signup, copied invitations, join/reload and Team Draft → review → Ready at 320/390/1440. Separate Personal text never enters the workspace. This is local row 26 evidence, not real email, provider or hosted acceptance.

### Additional setup and help checks

- [Exact WhatsApp service address](QA-WHATSAPP-EXACT-SETUP-ADDRESS.md): editing an address suppresses the old result; an Accounts detour and delayed response cannot reassign that result to the new address. This is local readiness only, not a connected account or send.
- [Public client feedback guide](../../help.html#client-review): FAQ to Help to the exact Queue action, with existing connected-backend link creation, guest feedback and revoke tested on mobile and desktop using fictional data.

- [First empty shared WhatsApp Inbox](QA-WHATSAPP-EMPTY-SETUP.md): the exact Accounts handoff distinguishes zero conversations from a filtered list. Owner/admin guide, editor handoff, viewer boundary and first synthetic inbound verified; hosted WhatsApp remains unverified.

- [Library capacity protects Queue originals](QA-LIBRARY-CAPACITY-ORIGINALS.md): both Library-add paths reject overflow with no eviction. Exact local carousel originals stay downloadable after reload, including when another tab takes the last free slot. Hosted storage and delivery acceptance remain open.

- [Explicit Library removal](QA-LIBRARY-REMOVE-SHARED-ORIGINAL.md): the current original remains downloadable if another tab saved it to a carousel, and the selected removal preserves unrelated new Library uploads. This closes the reproduced local stale-tab case, not the hosted-storage or provider gate.

### Additional Queue delivery check for row 25

- [Exact Queue copy/edit from Publishing status](QA-QUEUE-OPERATOR-PUBLICATION.md#exact-post-handoff-from-publishing-status): held Team activity opens the correct post instead of a same-number browser draft. An unmatched Personal attempt retains authorized review only; after explicit download the matching Personal post works. This does not exercise provider calls or close hosted delivery acceptance.

- [Single-photo Personal Queue original](QA-PERSONAL-SINGLE-IMAGE-ORIGINAL.md): exact JPEG bytes after save/edit/reload and removal of the Library entry, separate preview and missing-original states, and an explicit warning before Personal server replacement. Local original retention does not close hosted storage or portable backup acceptance.

- [Exact Workspace Analytics range](QA-WORKSPACE-ANALYTICS-PERIOD.md): new Personal manual record and exact connected-mode fixture verified at 320/390/1440, including stale and failed reads and genuine zero. No hosted provider verification.

- [Composer attachment status and media validation](QA-COMPOSER-ATTACHMENT-STATUS.md): repaired the onboarding-to-media fixture and verified exact reconnection, missing-original refusal, file/type limits and synthetic Team request boundaries. Hosted original transport remains separate.

- [Local Calendar return entry](QA-CALENDAR-RETURN-ENTRY.md): exact draft edit, date and filter restoration after Queue reload, keyboard focus and fresh defaults in tested Chromium; no browser-wide scope persistence or change to hosted acceptance.

- [Two-tab Outreach note conflicts](QA-OUTREACH-NOTE-CONFLICTS.md): exact brand/sender handoff, cancel and reply recovery preserve newer status, opt-out and date changes on the tested browser-local path. No hosted or outbound operation was exercised.

- [Pricing local publishing guide](../../website/pricing.html#manual-workflow): Compare and Pricing lead to the correct local and connected options; the documented Draft → Edit → Ready → local Mark as posted flow completed. No external publication or billing change.

- [First local backend start](QA-FIRST-LOCAL-BACKEND-START.md), chunk 12: exact loopback address and preview origin, real local signup and restart persistence, no scheduled publication, and separate allowlisted same-origin mode verified. This does not close the HTTPS staging, backup, role and real provider gate.

- [Two-profile Personal backup restore](QA-BACKUP-SINGLE-IMAGE-PROFILES.md): exact original in the source browser, recipient Cancel/restore and different queued drafts, explicit preview-only state in Compose, and delayed read isolation verified. Portable original storage and hosted recovery remain separate.

- [Exact account CSV review](QA-CSV-ACCOUNT-SCOPE.md): mixed platform/timezone, duplicate and malformed rows, Cancel/retry, exact account warning and draft reload verified. Team, Google Sheets, editable mappings and provider imports are not covered.

- [Keyboard-only first draft](QA-QUEUE-KEYBOARD-FOCUS-NOTICE.md): 48 accessibility-tree checks across four actual Chromium journeys, including narrow reflow and a separate pointer guard. No claim of native browser zoom or screen-reader acceptance.

- [Download a first posts CSV template](QA-DOWNLOAD-POSTS-CSV-TEMPLATE.md): actual file from Library re-imported in an independent fresh browser profile; cancel, exact draft reload, and a duplicate retry checked at three widths. Spreadsheet applications and cloud/Team import are outside this result.

- [Custom posts CSV mapping](QA-MAP-CUSTOM-POSTS-CSV.md): required/optional source choices, duplicate column rejection, retention of exact content/timing and Back/Forward no-write verified at three sizes. Team, cloud/Sheets and automatic third-party imports remain outside this result.

- [Features to exact client feedback guide](QA-FEATURE-CLIENT-FEEDBACK.md), chunk 30: mobile touch and desktop keyboard reach the correct Help section and Queue; no client link created on a hosted service.

- [Keyboard Search landing](QA-WORKSPACE-SEARCH-KEYBOARD.md), chunk 28: exact section/setup heading, unchanged entity actions and retained drafts; native assistive-technology acceptance remains separate.

- [Primary photo description](QA-PERSONAL-IMAGE-ALT-TEXT.md), chunk 24: local preview, Queue, manual copy, detached backup and exact Team/Personal separation verified. No per-slide/editorial or live provider acceptance.

- [Public Help to WhatsApp practice](QA-WHATSAPP-PUBLIC-HELP.md), chunks 16 and 30: touch and keyboard paths reach the fictional practice without sending. Hosted conversations and provider identity are not verified by the guide.

- [Campaigns toolbox navigation](QA-CAMPAIGN-TOOLBOX-TABS.md), chunks 28–29: all eight tabs, both directions, touch and one visible work panel; no broader redesign acceptance or provider operation.

- [Visible Back to Accounts](QA-ACCOUNT-CONNECTION-DETAILS.md#back-to-accounts-follows-the-path-the-user-came-from), chunks 14 and 28: exact filtered return, direct-link safety and unchanged earlier first draft at 320/390/1440; no hosted provider claim.

- [WhatsApp practice does not create real Contacts](QA-WHATSAPP-PRACTICE-CONTACTS.md), chunks 16 and 19: separate fictional drafts, CRM count/export, positive Manual Inbox and disposable shared-Inbox path. No hosted provider verification.

- [Reconcile an accepted shared Inbox reply](QA-WHATSAPP-REPLY-DRAFT-RECONCILIATION.md), chunk 18: exact delayed receipt, workspace and draft revision tested with fictional browser responses. No real-provider verification.

- [Compose destination-only recovery](QA-COMPOSER-DESTINATION-RECOVERY.md), chunks 13 and 24: deliberate exact Personal choice restored through reload, temporary Queue edit and backup, with missing-account safety and no post on blank Save. No provider traffic or Calendar redesign.

- [Independent Support draft preservation](QA-SUPPORT-PRESERVE-OPEN-REPLY.md), chunk 27: own-request receipt insertion; delayed and failed refresh; exact multiline unsent reply and staff/session guards. Disposable local server only.

- [Restore a backdated manual Analytics reading to view](QA-MANUAL-ANALYTICS-DATE-RECOVERY.md), chunk 22: direct filter handoff, exact selected range and CSV, local only. No live analytics/provider verification.

- [Sites editor resume and ZIP identity](QA-SITE-EDITOR-RESUME-EXACT.md), chunks 28–29: exact Website page, Funnel step and ZIP retained across reload/back; tested missing IDs and separate browser tabs. This does not publish or configure a live website.

### Local recovery follow-up (r298)

- [Queue edit save recovery](QA-COMPOSER-QUEUE-SAVE-RECOVERY.md): a failed Personal Queue edit now leaves recovery guidance beside Save, without discarding the edited text.
- [Concurrent Library saved items](QA-LIBRARY-SAVED-ITEM-CONFLICTS.md): a stale add, edit, removal or undo does not overwrite the newer browser list. These checks do not establish hosted sync or publishing.

### Exact destination follow-up (r299)

- [Calendar Next slot](QA-CALENDAR-NEXT-QUEUE-SLOT.md): checked configured posting days, same-account overlaps across time zones, an unrelated account, undo and no available slot. The local Draft is not published.
- [Manual Inbox receiving account](QA-INBOX-CHANGE-ACCOUNT-CONFLICT.md): an account removed in another tab cannot replace the exact existing record. A fresh, valid change persists through reload; no message is sent.

### A–Z acceptance recheck

[Exact r299 recheck](QA-A-Z-RECHECK-R299.md) records the latest local evidence against each of the 19 build rows. It retains every hosted, provider, parity and independent review requirement.

- [Docker hosted package](QA-DOCKER-HOSTED-PACKAGE.md), chunk 12: actual production entry started from the reproduced runtime copy layout; HTML, asset and closed-rehearsal checks passed. Docker daemon, production volume and HTTPS deployment were not exercised.

- [Append a saved caption template](QA-TEMPLATE-APPEND-CAPTION.md), chunk 24: existing caption, first comment, account and reload behavior verified; stale prompts cannot write over the newer saved draft. Connected media and transport are unaffected.

### Sites & Funnels follow-up, chunk 27

- [Local capacity safeguards](QA-SITE-BUILDER-CAPACITY.md): six Chromium scenarios passed. The 19-row register still separates delivered slices from end-to-end acceptance; no hosted or final gate closes here.

### Inbox, Comments and WhatsApp navigation, rows 17, 20, 21 and 28

[Separate workspace pages](QA-COMMENTS-INBOX-ROUTES.md) keep Comments out of Inbox and make WhatsApp's sign-in path direct. Use the [live checklist](LIVE-ACCEPTANCE-CHECKLIST.md) to close the provider rows in order. Availability of the app pages does not mean a real WhatsApp conversation was received, a live post was published or account analytics were synced.

- [WhatsApp sign-in return](QA-WHATSAPP-SIGN-IN-RETURN.md): connected entry no longer requires a second navigation click; verified with synthetic workspace roles. Provider acceptance remains open.

- [Exact page and funnel-step removal](QA-SITE-REMOVE-PAGE.md), row 27: local editing and export now remove only the confirmed page and protect previous versions. Hosted publishing and broader acceptance remain separate.

- [Team input on exact revision](QA-TEAM-REVIEW-OPINIONS.md), row 26: local owner/admin can each record non-final input without readying or publishing. Enforced quorum and hosted adoption remain open.

- [Required two-person Team approval](REQUIRED-TEAM-APPROVAL-GAP.md), row 26: confirmed requirement, owner opt-in and guarded release in schema v42. Do not count existing advisory input or deferred hosted approval, actual publishing, WhatsApp, Analytics, or final QA as accepted.

- [Duplicate a saved Sites draft](QA-SITE-DUPLICATE-DRAFT.md), row 30: copy an exact local page or step without replacing the entry page, copying test counts or arming copied built-in forms; export verified, hosting unchanged.

- [Two-person approval tile](QA-TEAM-APPROVAL-TILE.md), row 26: makes the selected workspace rule discoverable in Team without duplicating the owner action. Older backends do not show an editable setting. Scope is the Tile and local workflow; the hosted gate remains open.

- [Backend and browser regression recheck](QA-WINDOWS-BACKEND-REHEARSAL.md): 834 local backend and trust checks plus 22 browser cases on Comments sign-in, WhatsApp draft recovery and takeover, exact Analytics periods and publishing records. Windows also passed 834 checks and the restart/restore smoke. The external gates and historical scope remain unchanged.
