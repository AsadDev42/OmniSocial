# OmniSocial progress

## Dec 22 — GSD v106 mobile zero-overlap/cutoff overhaul, backend security hardening & pending feature fixes

- Fixed every empirically measured mobile overlap (`176 → 0`), mobile text cutoff (`24 → 0` at 320px, `25 → 0` in `phone-shell`), dark-mode contrast failure (`175 → 0`), and `768px` header/competitor overflow across all 18 screens without removing any feature.
- Hardened `/api/complete` with SQLite backing (`db`), strict per-tenant isolation, fail-closed public Meta WhatsApp webhook, rate-limited public client share-decide, server-side approval verification on `/publish-now`, email-relay prevention, `asyncRoute` wrapping, and SSRF protection in `native-engine.js`.
- Fixed `manifest.webmanifest` brand identity freeze (`7/7` CI gate pass), `mobile/bundle.mjs` Capacitor packager (`49` assets staged), dynamic version busting in `update-check.js`, `technical-architecture.drawio` sync (`v106`), stale website Meta-ads copy, and restored Calendar enhancements (`Export .ics`, filters, Best times, undated drafts), Analytics rollup parity, cross-module `recordBackupBaseline`, full-inventory Library media search, and manual copy formatting. See [CHANGES.md](../../CHANGES.md) and [QA.md](QA.md).

## Dec 19 — Canonical workspace actions

- One caption-template list in Library, no unrelated Inbox/Outreach footer links, and one backup export in Settings. Workspace Search opens the posting-time disclosure. [Verification](QA-CANONICAL-WORKSPACE-ACTIONS.md). No provider behavior changed.

## Dec 18 — Clearer default screens

- Overview removes repeated counters. Queue exposes search and statuses without opening extra filters. Library puts saved content before creation and import forms. [Browser and fixture evidence](QA-CLEAR-DAILY-SURFACES.md).

## Dec 18 — Everyday workspace wayfinding

- Overview leads with actionable posts and routes to Queue. Mobile More shows the current destination. Accounts and Connections use flat worklists. [Browser and fixture evidence](QA-EVERYDAY-WORKSPACE.md). No live provider behavior changed.

## Dec 18 — One website demo and clearer daily work

- Consolidated the editable homepage demo, moved the phone preview beside drafting, and clarified manual delivery and connected-source states. Logo, shadcn/ui and Calendar layout are unchanged. [Browser/fixture evidence](QA-CLEAR-DAILY-WORK.md). This is not provider or hosted-backend acceptance.

## Dec 18 — Isolate Windows backend test timing

- [Windows verification](QA-WINDOWS-BACKEND-REHEARSAL.md): preserve the full test list, check every MCP reply, and separate the migration and WhatsApp/export fixtures. Runtime and deployment are unchanged.

## Dec 18 — Show the approval rule in Team

- [Two-person approval tile](QA-TEAM-APPROVAL-TILE.md): one owner control; read-only rule for teammates; older servers explicitly require an update. [Acceptance counts](CHUNK-ACCEPTANCE-2026-12-18.md#current-disposition) separate local checks from the outstanding hosted and final gates.

## Dec 18 — Save the hosted backend handoff in Git

- [Hosted backend handoff](HOSTED-BACKEND-HANDOFF.md): source and schema preserved; container, backup and hosting paths linked. No host selected or deployed. Live verification is explicitly deferred.

## Dec 18 — Record separate Team input on a draft

- [Team input QA](QA-TEAM-REVIEW-OPINIONS.md): per-reviewer input stays non-final and scoped to the exact review revision. An upgraded backend is required; a mandatory approval count is not implemented in this slice.

## Dec 18 — Block stale Sites exports

- [Stale export QA](QA-SITE-STALE-EXPORT.md): old tabs cannot export superseded HTML or page order; reload exports the newer draft without replacing other data.

## Dec 18 — Reorder local pages and funnel steps

- [Page order QA](QA-SITE-PAGE-ORDER.md): stable selection after a move and reload, explicit start-page change, and exact ZIP references.

## Dec 18 — Remove an exact page or step in Sites & Funnels

- [Page removal QA](QA-SITE-REMOVE-PAGE.md): one confirmed page can leave the draft and export without deleting its project or saved versions. The final product-wide QA pass is deferred by the owner.

## Dec 18 — Fresh checklist evidence for all 19 build/redesign rows

- [r319 acceptance sweep](QA-ACCEPTANCE-SWEEP-R319.md): 36 local suites, exact Docker restart and restore in CI, 17 live sitemap URLs, and alternate-engine route smoke. Fixed two stale WhatsApp QA selectors; no runtime behavior change.

## Dec 18 — Return directly to Comments after sign-in

- [Comments sign-in QA](QA-COMMENTS-SIGN-IN-RETURN.md): one entry action, correct destination and no automatic provider lookup.

## Dec 18 — Open verified workspace profiles from Accounts

- [Native profile handoff QA](QA-WORKSPACE-NATIVE-PROFILES.md): exact supported profiles can be opened from workspace-only rows, with no native bio/cover editing claimed inside OmniSocial.

## Dec 18 — Clear unavailable WhatsApp conversations from the list

- [Unavailable thread QA](QA-WHATSAPP-UNAVAILABLE-THREAD.md): exact not-found removes the stale row and unread count without clearing unsaved text.

## Dec 18 — Return directly to WhatsApp after sign-in

- [WhatsApp sign-in QA](QA-WHATSAPP-SIGN-IN-RETURN.md): keeps the intended screen through an authenticated sign-in and retries. Hosted services are not claimed live.
- [Owner build playbook](OWNER-BUILD-PLAYBOOK.md): fixed shadcn/ui design system, stage-specific skills, release QA and security rules.

## Dec 18 — Separate Inbox, Comments, and WhatsApp

- [Navigation and scope](QA-COMMENTS-INBOX-ROUTES.md); [live acceptance checklist](LIVE-ACCEPTANCE-CHECKLIST.md).

## Dec 18 — Keep newer Sites edits when another tab is stale

- [Two-tab Sites QA](QA-SITE-STALE-EDITOR.md): old edit and delete intents cannot replace an already-saved newer draft. Campaigns can list project destinations without changing the editor.

## Dec 18 — Prevent Sites & Funnels drafts from disappearing at capacity

- [Sites capacity QA](QA-SITE-BUILDER-CAPACITY.md): block oversized additions before writing or changing the selected project, page or block. Existing Link in Bio can still be refreshed.

## Dec 18 — Return pending campaign reviews to Draft

- [Campaign review recovery QA](QA-CAMPAIGN-RETURN-TO-DRAFT.md): correct and resubmit the existing draft without overwriting a newer decision.

## Dec 18 — Correct saved campaign drafts and separate synced Queue copy fields

- [Campaign draft edit QA](QA-CAMPAIGN-EDIT-DRAFT.md): edit the exact saved draft in place, with cancel, storage retry and review-state protection.
- [Synced Ready copy QA](QA-SYNCED-READY-COPY-FIELDS.md): copy caption and first comment separately without recording a publication.

## Dec 18 — Record external landing pages in Campaign drafts

- [Campaign destination QA](QA-CAMPAIGN-LANDING-PAGE.md): drafts can save one linked project or one optional HTTPS destination. The preview, reload and Personal backup keep the destination local.

## Dec 18 — Confirm the exact connection before showing success

- [Connection confirmation QA](QA-CONNECTION-CONFIRMATION-CONTEXT.md): stale setup stops before verification; a pending or mismatched result never shows connected.

## Dec 18 — Keep the saved caption when a template cannot be saved

- [Template quota QA](QA-LIBRARY-TEMPLATE-SAVE-FEEDBACK.md): failed append or replacement retains the previous caption and reports the failure; retry saves normally.

## Dec 18 — Guard Library link replacement against stale Compose drafts

- [Media handoff QA](QA-LIBRARY-MEDIA-HANDOFF-GUARD.md): stale confirmation and blocked writes cannot replace the previous attachment, and a link-only draft survives reload.

## Dec 18 — Search the full Media links list and keep mobile actions reachable

- [Media links QA](QA-LIBRARY-MEDIA-LINK-SEARCH.md): the 201st link is searchable by title or URL; long URLs do not push row actions off the phone screen.

## Dec 18 — Find any saved Library item by name or text

- [Library inventory search proof](QA-LIBRARY-SEARCH-FULL-INVENTORY.md): saved item 201 is searchable, editable and usable in Compose. Real browser searches stay bounded and disclose when more matches exist.

## Dec 18 — Block copying outdated Manual Inbox replies

- [Current reply copy QA](QA-MANUAL-INBOX-CURRENT-REPLY-COPY.md): another tab’s saved revision can no longer leave old text on the clipboard. Reload and reopen to copy the current version.

## Dec 18 — Make Free tools discoverable and the posting-time calculator fit phones

- [Public tools QA](QA-PUBLIC-TOOLS-DISCOVERY.md): four indexable routes added to the sitemap; the heatmap scrolls inside the calculator, not across the whole page. The homepage distinguishes previews from actual publishing.

## Dec 18 — Export only the contacts shown by the filters

- [Contacts CSV scope proof](QA-CONTACTS-FILTERED-EXPORT.md): both List and Pipeline export only matching records, and a stale view cannot download unseen browser changes.

## Dec 18 — Copy saved thread parts from Queue

- [Manual thread handoff](QA-MANUAL-QUEUE-THREAD.md): open the exact Personal post, copy saved parts in order, and keep manual publishing and status separate. Chromium passed at three widths.

## Dec 18 — Rehearse restore into a clean Docker volume

- [Docker restore check](QA-DOCKER-HOSTED-PACKAGE.md): CI checks that a private checkpoint restores the exact synthetic workspace and draft, refuses to overwrite an existing database, and starts without the original volume attached. This does not certify a production restore or HTTPS deployment.

## Dec 18 — Append a saved caption template

- [Caption template reuse](QA-TEMPLATE-APPEND-CAPTION.md): append to an existing caption without removing the first comment or switching the receiving account. A stale prompt does not overwrite another tab.

## Dec 18 — Keep Calendar slot choices and Inbox account changes exact

- [Calendar Next slot](QA-CALENDAR-NEXT-QUEUE-SLOT.md): uses the same exact-account and posting-day rules as Compose, compares times across zones, and leaves the draft undated when no slot is open.
- [Manual Inbox account change](QA-INBOX-CHANGE-ACCOUNT-CONFLICT.md): a removed receiving account cannot be selected from a stale prompt, and reloading keeps the same message and unsent reply.

## Dec 18 — Protect Library saves and recover Queue edits

- [Library Saved Items](QA-LIBRARY-SAVED-ITEM-CONFLICTS.md): stale tabs no longer silently replace newer caption templates, and the add form preserves unsaved input while the list refreshes.
- [Queue save recovery](QA-COMPOSER-QUEUE-SAVE-RECOVERY.md): keeps recovery instructions visible beside Save and leaves the exact edits in the form for a safe retry.

## Dec 18 — Resume the exact Sites or Funnels editor after reload

- [Selected page and exact ZIP](QA-SITE-EDITOR-RESUME-EXACT.md): the editor keeps its selected local project and page for the tab. Unavailable selections require an explicit choice before downloading.

## Dec 18 — Find an Analytics reading outside the selected dates

- [First manual entry to CSV](QA-MANUAL-ANALYTICS-DATE-RECOVERY.md): the save receipt now leads to the existing date filter without changing the chosen report or adding a new export path.

## Dec 18 — Keep an unsent Support reply during other work

- [Support reply preservation](QA-SUPPORT-PRESERVE-OPEN-REPLY.md): saving another request or receiving a slow refresh leaves the exact independent draft open. Updates still require deliberate submission.

## Dec 18 — Restore the chosen destination before the caption exists

- [Destination-only Compose recovery](QA-COMPOSER-DESTINATION-RECOVERY.md): explicitly chosen Personal platform and account survive reload and backup. Defaults are not a draft, removed accounts are not swapped, and a selection cannot create a post.

## Dec 18 — Don’t reopen an already accepted WhatsApp reply as a draft

- [Scoped reply reconciliation](QA-WHATSAPP-REPLY-DRAFT-RECONCILIATION.md): switching workspaces no longer leaves a copy of the accepted reply as a draft; newer drafts and unclear receipts stay intact.

## Dec 18 — Keep WhatsApp practice out of Contacts

- [Practice-to-Contacts boundary](QA-WHATSAPP-PRACTICE-CONTACTS.md): direct save and bulk sync no longer mix fictional conversations into business Contacts or CSV. Existing Contacts stay; Manual Inbox and authorized shared saves still work in browser fixtures.

## Dec 18 — Back to accounts keeps the original search

- [Visible Back proof](QA-ACCOUNT-CONNECTION-DETAILS.md#back-to-accounts-follows-the-path-the-user-came-from): returns to exact scoped filters after reload and does not reopen the abandoned detail. Direct links and unproven origins return safely to the current directory.

## Dec 18 — Open one Campaigns tool at a time

- [Campaigns toolbox test](QA-CAMPAIGN-TOOLBOX-TABS.md): keyboard reaches all eight tools, scrolls the active tab into view, and keeps the current draft when returning. Two work panels no longer stack.

## Dec 18 — Explain WhatsApp practice and live setup separately

- [Public Help to WhatsApp](QA-WHATSAPP-PUBLIC-HELP.md): real steps for local fictional practice and live Inbox prerequisites. A server reachability check and test reply do not establish real delivery.

## Dec 18 — Keep a photo’s alt text with the draft

- [Compose, Queue and backup proof](QA-PERSONAL-IMAGE-ALT-TEXT.md): one input beside Media; exact draft/reload, manual clipboard and backup round trips. Replacing a photo never reuses its description. No connected-provider claim.

## Dec 18 — Put keyboard focus on the Search destination

- [Keyboard Search navigation](QA-WORKSPACE-SEARCH-KEYBOARD.md): opening a section now focuses its visible heading, including required setup; exact account and post commands, Escape, Back and pointer behavior still work.

## Dec 18 — Put client feedback on the correct public route

- [Features review handoff](QA-FEATURE-CLIENT-FEEDBACK.md): direct client feedback guidance, separate from adding a teammate; verified to Queue on mobile and keyboard desktop. No hosted client link was created.

## Dec 18 — Map custom posts CSV headings before draft review

- [Custom column browser proof](QA-MAP-CUSTOM-POSTS-CSV.md): choose exact source columns if Platform or Caption is unrecognized, then use the same draft review. Standard CSVs still go directly to review. Team exclusions, exact account checks, and cancellation stay in force, including navigating Back and Forward.

## Dec 18 — Start an import with a Posts CSV template

- [Download/re-import proof](QA-DOWNLOAD-POSTS-CSV-TEMPLATE.md): one template action beside Library import, even before the first post. Example stays a Personal Draft with no account or date. The download never reads existing records or contacts a provider.

## Dec 18 — Keyboard focus stays visible after saving a draft

- [Keyboard and reflow evidence](QA-QUEUE-KEYBOARD-FOCUS-NOTICE.md): a retained save receipt no longer covers focused Queue Edit or its Caption handoff in the tested viewport. No scroll without overlap or on pointer focus. Native 200% zoom and assistive-technology sessions remain to be verified.

## Dec 18 — CSV review identifies unavailable destination accounts

- [Mixed-platform proof](QA-CSV-ACCOUNT-SCOPE.md): CSV review flags a named account unavailable on the exact row platform. The user can still save the supplied account and fields as a Personal draft; no account is substituted and nothing sends or schedules.

## Dec 18 — Verify the original after reopening a restored post

- [Two-browser backup evidence](QA-BACKUP-SINGLE-IMAGE-PROFILES.md): the restore review identifies saved previews and Compose displays an original only after resolving the exact device reference. A different photo with the same preview or a delayed read after leaving Edit cannot substitute its bytes. This does not add portable original-file backups.

## Dec 18 — First local backend start

- [Verified startup and restart](QA-FIRST-LOCAL-BACKEND-START.md): revised setup distinguishes an API-only local rehearsal from a hosted planner and keeps SQLite and configuration out of static files. Local signup, owner access, exact draft and Ready state survived restart with publishing off. The release smoke also passed; HTTPS staging and real delivery remain open.

## Dec 18 — Pricing guide explains Draft versus Ready

- The public manual-posting instructions now explain how an undated Draft becomes Ready before Mark as posted is available. Compare → Pricing → local planner was checked at 320/390 touch and 1440 keyboard. Pricing cards, origin of provider costs, and the application were unchanged.

## Dec 18 — First Team draft opens in the selected workspace

- [Fresh owner, Editor and Admin evidence](QA-FRESH-WORKSPACE-REVIEW-HANDOFF.md): after accepting a real loopback invitation, the first Post queue → Team filter → New post keeps the exact workspace. It doesn’t move a separate Personal draft. The Editor’s actual review is then visible to the invited Admin at 320/390/1440; no email or delivery was exercised.

## Dec 18 — Outreach notes respect newer changes

- [Exact two-tab evidence](QA-OUTREACH-NOTE-CONFLICTS.md): a reply note cannot put a stopped brand back into Sent or undo a different brand's corrected date. Conflicting edits write nothing; unsaved prompt text can be copied only while the original browser account is active. Nothing is sent.

## Dec 18 — Return to the same Calendar view

- [Mobile planner evidence](QA-CALENDAR-RETURN-ENTRY.md): local Month/Week Back and reload keep the Calendar entry's date and filters after using Queue or Compose. Deliberately changing the view or filters clears the previous return point. A fresh tab does not inherit it; no client or workspace identifiers are added to the URL. Calendar layout is unchanged.

## Dec 18 — Honest Composer attachment restore status

- [Updated real browser validation](QA-COMPOSER-ATTACHMENT-STATUS.md): a loading state no longer claims a recoverable local attachment is missing. The recovered original and a preview-only fallback are labeled separately, and the Original action does not substitute a preview. Browser-local only; no new hosted/media transport claim.

## Dec 18 — Workspace Analytics uses the selected dates

- [Range test evidence](QA-WORKSPACE-ANALYTICS-PERIOD.md): changing date ranges clears previous-range values while the exact report loads, rejects late responses, and keeps measured zero distinct from missing data. New Personal manual records continue to work without a connection.

## Dec 18 — Download single-photo originals from Personal Queue

- [Exact original and preview proof](QA-PERSONAL-SINGLE-IMAGE-ORIGINAL.md): a direct or Library photo stays available at original quality after save, edit and reload on the same browser. Missing originals are not confused with a preview. Server downloads warn before replacing those references; JSON and server sync do not carry the original files. Team and provider paths did not change.

## Dec 18 — Library removal CI contracts

- Two source assertions still required the old removal routine. They now check the current Library snapshot, the guarded exact removal and the durable original-reference checks. No product code, shipped assets, or permissions changed. The separate latency budget remains unchanged.

## Dec 18 — Delivery activity opens the exact post

- Queue recovery only copies and edits the exact loaded Team or synced Personal post, not an unrelated draft with the same browser number. If no exact post is loaded, the delivery attempt stays available to review. [Local browser evidence](QA-QUEUE-OPERATOR-PUBLICATION.md#exact-post-handoff-from-publishing-status); no provider request or change to retry or sync.

## Dec 18 — Remove the selected Library entry without losing newer work

- [Cross-tab Library removal proof](QA-LIBRARY-REMOVE-SHARED-ORIGINAL.md): the confirmed removal preserves unrelated uploads and originals used by a newer Queue carousel or a saved draft. If browser storage cannot establish that the original is unreferenced, the file stays. This cannot recover previously deleted files.

## Dec 18 — Keep saved media when the Library is full

- The 40-item browser Library no longer evicts old files when adding more. [Light and dark browser proof](QA-LIBRARY-CAPACITY-ORIGINALS.md) covers exact Queue downloads after reload and a second tab taking the last slot. Direct attachment and explicit removal keep their existing behaviour. This does not restore originals deleted by older builds.

## Dec 18 — First empty shared WhatsApp inbox

- The exact Accounts → Open WhatsApp route now gives owners and admins one setup next step when the shared inbox is truly empty, gives editors an owner handoff, and keeps only the header Refresh. [Six browser cases](QA-WHATSAPP-EMPTY-SETUP.md) with synthetic inbound and no provider traffic. No real-number verification or delivery claim.

## Dec 18 — Exact WhatsApp setup and public review help

- Editing the WhatsApp service address clears the old readiness result and link, preserves the pending address across a same-tab detour, and never silently checks the earlier service. [Fictional-address evidence](QA-WHATSAPP-EXACT-SETUP-ADDRESS.md); no live connection or send was tested.
- The public Help Center now explains the existing private client link, anonymous feedback, exact Queue history and revoke flow. No provider, backend, logo or design-token change.


## Dec 18 — Read and retry exact client feedback

- r263 (`6381b56`): guest caption notes and standard responses now appear in the exact authorized Queue history. Static Pages was verified; the new readback still needs the matching hosted backend.
- Follow-up: Try again keeps keyboard position in that review, including after a repeated failure. If access is lost, the focused card clears private content and announces the unavailable state. [Local evidence at 320/390/1440](QA-CLIENT-INLINE-REVIEW-HISTORY.md#keyboard-recovery-in-review-history); this does not close the broader Team/client release gate.

## Dec 17 — Coordinated Windows CI recovery

The local companion continued from `bdbc796` (r234) and reproduced the two Windows Meta Inbox CI failure causes. SQLite now installs its existing busy timeout before WAL startup and closes failed startup handles. The restart fixture closes its databases before directory removal. The actual lock regression fails before and passes after the change; 21 focused tests, the full 829-test backend suite, and all six workflow checks pass locally. [Exact evidence and limits](QA-WINDOWS-META-INBOX-CI.md). Node 22 receipt-test compatibility is owned by the existing OmniSocial chat in a separate patch; neither scope is a provider or deployment certification.

## Dec 17 — Compose, delivery, support and navigation (r227–r233)

- Personal WebM originals survive Queue reload; Team Studio Reel drafts retain a private original instead of an expiring URL. Team carousel revisions keep stale reviewer/client decisions from applying to newer files.
- Queue separates recording an unconfirmed attempt's negative outcome from Retry. Positive resolution requires the exact submitted revision. Delayed Nostr replies wait for the correct predecessor's receipt instead of skipping ahead.
- An open review retires standard and inline feedback together after a changed or revoked link and preserves only the person's own unsent text to copy.
- Help and support has private records, configured staff replies/close, and requester reopen. Runtime staff permissions are installation-specific; nobody is enabled by default and no notifications are sent. The sidebar's small desktop links now use 40 px targets (44 px on touch).
- One header Notifications entry keeps separate workspace and server state. At 320 px, Compose now shows the actual platform name, and the small-desktop Queue gives the platform and workspace filters more room.
- Latest merged slice: 828 local backend checks, strict OpenSpec, supported three-width browser tests, protected logo and tokens unchanged. Static Pages and the connected backend/provider are separate release checks. See the [reverification register](REVAMP-REVERIFY-2026-12-17.md) for exact scope, and the [action inventory addendum](ACTION-INVENTORY.md#dec-17-verification-addendum-r232) for current navigation.

## Dec 17 — Native Instagram reader and isolated STOP capture (r217)

- Connected messages now reads eligible Instagram Login accounts as well as Facebook Pages. The narrow live account workflow still needs a hosted backend and an authorized provider test.
- The strict WhatsApp test intake now records opt-outs without replying. Real PostgreSQL and live automated delivery are not verified. The approved logo and design system are unchanged.

## Dec 17 — Page selection and narrow-screen navigation (r216)

- Exact Facebook Page selection, opt-in Messenger permissions, native Instagram credential identity, and record-only WhatsApp intake were tested with synthetic fixtures. Connected Instagram reading, autonomous WhatsApp rule execution and real Meta authorization are not verified.
- At narrow widths the toolbar no longer covers Search; desktop and mobile navigation still keep their original actions and routes.

## Dec 17 — First connected Messenger reader (r215)

- Inbox now has a read-only Page Messenger reader. Synthetic upstream tests reached the actual web app, server, account selector, and conversation rendering without sending. Normal Page OAuth, Instagram, hosted deployment, and real provider authorization are separate remaining gates.
- WhatsApp parser now preserves the signed envelope’s destination IDs for future rule binding; no checkout or provider dispatch changed. See [current test scope](COMPETITOR-OPERATIONS.md#chunk-20a--read-only-facebook-page-messenger-in-inbox).

## Dec 17 — Shared WhatsApp rule drafts (r214)

- Bound workspace owners and admins can now save four shared draft types and test them against fictional events. Browser-only drafts stay separate. Conflict, role, and exact binding checks passed; the companion did not send anything.
- The browser no longer calls unpaused conversations “Automation active.” Comment-to-DM setup identifies the separate webhook and worker requirements.
- Real delivery, workspace rule execution and the full redesign remain open. See [the operation register](COMPETITOR-OPERATIONS.md#chunk-19b--shared-workspace-rule-drafts).

## Dec 17 — Automation rules and account binding (r213)

- WhatsApp: four local rule drafts, independent pause, and fictional-event previews. Preview never sends or schedules. Shared WhatsApp rule management is still separate and unverified.
- Instagram and Facebook Page: Comment-to-DM stays paused until an eligible exact account is selected. The backend rechecks the binding before execution. Evidence and limitations: [competitor operations](COMPETITOR-OPERATIONS.md#chunk-19--automation-previews-and-exact-account-activation).

## Dec 17 — Antigravity baseline and ten-competitor wiring audit

- Checked `a4b7b44` and public Pages r205. The public shell, core scripts, and marketing/tool pages returned the same static assets from main. Deployment of a connected production backend is not inferred.
- Reconciled owner scope in [Feedback](FEEDBACK.md), [Flow Map](../../FLOW-MAP.md), and [Feature Build Status](FEATURE-BUILD-STATUS.md). All seven Phase 3–7 routers are already mounted and the voice route remains default-OFF; do not apply archived code again.
- Current baseline: backend **766/766** with Node’s proxy disabled for local fixtures (normal cloud proxy routed the IPv6 loopback test incorrectly); strict OpenSpec validated **172/172** items; approved identity **13/13** assets match. This is not whole-product or real-provider acceptance.
- Open before redesign: canonical connection return path, scoped Queue review and held-post recovery, analytics scope and provider-vs-manual distinction, missing competitor workflows, and actionable app-vs-website claims. Follow the new numbered remediation chunks in the register and keep existing design protection in force.

## Dec 17 — Full Main Reconciliation: Phases 0–7 Parity + Flow-Map Lock + Node 22.13 CI (`omnisocial-v41-r205`)

- **Reconciled `origin/main` (`52c15d0`) + Local Verified `main` (`ec0f124`):** Preserved 100% of both branches with zero dropped commits — uniting `FLOW-MAP.md` (`V-02`, `V-10`, `V-11`, `V-16`, `V-19`, `V-20`), 4-state coverage (`Empty`/`aria-busy`/`role="alert"`), `openspec/changes/fix-flow-map-navigation-states/`, `backend/test/flow-map-states.test.js`, Node 22.13 SQLite `runImmediate` savepoint fallback & Windows benchmark cleanup (`52c15d0`), and RC-6/RC-10 fixes WITH all **37** unified channels, unified SQLite Migration **#34** (`80` tables synced in `database-er.drawio` & `technical-architecture.drawio`), all **7** Phase 3–7 Express routers (including opt-in **Phase 7 Voice AI** strictly default-OFF `OMNI_VOICE_ENABLED=0` and `$0` default self-hosted billing `OMNI_SAAS_BILLING=0`), Phase 3–6 `scheduler.js` workers, hosted `/OmniSocial/website/tools/*` allowlist + redirect (`ec0f124`), all **10** parity modules precached in `sw.js` (`omnisocial-v41-r205`), and full `backend/scripts/run-tests.cjs` coverage (`evals/social-os-evals.test.js` + `full-parity-integration.test.js` + `flow-map-states.test.js` + `phase7-voice-agents.test.js`).

## Dec 17 — Flow Map Lock, Single-Home Cleanup, 4-State Coverage & Incremental Phase 3–6 Wiring (`omnisocial-v41-r204`)

- **Map & Spec Lock (Chunk 1):** Archived all 90 unwired Phase 3–7 WIP files on `wip/postiz-p3-p7-unwired-archive` (`cf7b741`), branched cleanly to `feat/flow-map-core-fixes`, locked all 7 Pre-Code Locks in `FLOW-MAP.md`, and validated strict OpenSpec change `openspec/changes/fix-flow-map-navigation-states/`.
- **Navigation, Single-Home & 4-State Fixes (Chunks 2–5):** Removed `#overview-growth-card` sidebar nav-clone from Overview (`V-20`), pruned 4 dead `closeAnd*` keys from `app.js` `ACTIONS` (`V-19`), surfaced inline `#accounts-conn-summary` inside `#s-accounts` (`V-11`), removed the legacy `addUtm` duplicate button from Compose (`V-02`, reclaiming 98 bytes in `index.html` to `69,590 / 70,000` LF bytes), consolidated Campaigns' two stacked AI DM simulators into one unified Flow Simulator with FAQ pricing preset (`V-16`), added Library → Sites Link-in-Bio handoff (`V-10`), added explicit Empty (`.empty`), Loading (`aria-busy`), and Error (`role="alert"` + Retry/recovery) states across all 8 workspace modules (`whatsapp-inbox.js`, `contacts-crm.js`, `sites-funnels.js`, `campaigns-ai.js`, `channel-connect.js`, `composer-rich.js`, `agents-hub.js`, `automations-ui.js`), and fixed an unprompted local/static `404` on `/api/v1/openapi.json` in `agents-hub.js` caught during live headless Chrome click-through QA.
- **Incremental Phase 3–6 Wiring (Chunk 6):** Mounted all 6 Phase 3–6 Express routers (`media-routes.js`, `channels/oauth-routes.js`, `plugs-routes.js`, `live-analytics-routes.js`, `agents/ai-routes.js`, `enterprise-routes.js`) plus `automations-engine.js` and 22 channel adapters directly into `backend/src/app.js`, wired `media-studio.js`, `copilot-ui.js`, and `i18n-rtl.js` into `channel-connect.js` `PARITY_MODULES` and `sw.js` `SHELL` (`omnisocial-v41-r204`), and kept Voice/Audio (`voice-copilot.js`, `voice-bridge.js`, `tools/voice-agents/`) paused/excluded on `wip/postiz-p3-p7-unwired-archive` per owner policy.
- **Verification & Boundaries:** Verified full backend Node test suite + Phase 3–6 suites + `flow-map-states.test.js` (`createApp()` live HTTP checks across all 6 mounted route namespaces), `node scripts/workflow-gate.mjs --fast` (`6/6` passed, `171/171` OpenSpec strict, `95` SW assets, `13` frozen brand assets intact), and live headless Chrome CDP click-through at `1440×900` and `390×844` (Light & Dark, `0` console errors, `0` page errors, `0` HTTP `>=400` errors, `0` horizontal overflow). Approved logo/favicons, `#s-calendar`, `DESIGN-SYSTEM.md` tokens, and `website/*` remain untouched; live third-party OAuth/SMTP/Stripe credentials remain hosted staging gates.

## Dec 17 — Final Deferred Workflow Findings Applied: RC-6 Hold Resolution, RC-10 Reply Idempotency & Fast-ACK Webhook (`omnisocial-v41-r199`)

- **RC-6 Operator Delivery-Hold Resolution (`backend/src/app.js`, `backend/src/scheduler.js`, `backend/test/workflow-architect-fixes.test.js`):** Added `POST /api/queue/:postId/resolve-hold` accepting `{ resolution: 'confirmed_published' | 'confirmed_not_published', note?, provider_post_url? }` with strict personal-owner / workspace `owner`/`admin` RBAC, `BEGIN IMMEDIATE` atomicity, `<15m` live in-flight `DELIVERY_IN_PROGRESS` protection, `sync_version` / `audit_log` recording, and `can_resolve_hold` on `GET /api/queue` (`WF-RC6`).
- **RC-10A End-to-End WhatsApp Reply Idempotency (`whatsapp-inbox.js`, `backend/src/whatsapp-inbox.js`, `whatsapp-tool/apps/api/src/inbox/omni-inbox.routes.ts`):** Added retry-stable per-attempt `Idempotency-Key` / `requestId` (`replyRetries` in frontend -> validation, header forwarding, `409` conflict propagation, and replay audit dedupe in OmniSocial backend -> `KeyedLock` serialization + bounded 24h/2,000-entry receipt cache + `409` payload-mismatch protection in Companion; also replaced raw `ROLLBACK` in team-note handlers with `rollbackIfActive(db)`) (`WF-RC10`, `WF-RC10A`).
- **RC-10B Non-Blocking `POST /webhooks/whatsapp` Fast-ACK (`whatsapp-tool/apps/api/src/{inbox/inbox.service,whatsapp/whatsapp.routes,config/env,app,index}.ts`):** Decoupled slow checkout/AI/media automation hooks from the synchronous webhook persistence path via `handleInbound(event, { deferHook })` (auto-enabled in production and whenever the live `cloud-api` adapter is active, or via `WEBHOOK_ASYNC_PROCESSING=true`) with per-conversation `KeyedLock` ordering, pre-execution `botMuted` re-check, and graceful `drainPendingHooks()` on `SIGINT`/`SIGTERM` while keeping local stub/smoke execution deterministic (`WF-RC10B`).
- **Specs, Diagram & Cache Sync:** Marked `RC-6` and `RC-10` Fixed in `docs/workflows/WORKFLOW-scheduled-publishing.md` and `WORKFLOW-whatsapp-shared-inbox-and-companion.md`, refreshed `docs/workflows/DISCOVERY-AUDIT.md` & `REGISTRY.md` to `PRAGMA user_version = 30` / `0` deferred High findings, updated `QA-TRIFECTA-AUDIT-2026-12-17.md`, and bumped `sw.js` + `technical-architecture.drawio` to `omnisocial-v41-r199`.

## Dec 17 — 3-Pillar Independent Audit & Remediation: GIS QA v30, Model QA Pass #2 & Workflow Architect 75/75 Zero-Missing (`omnisocial-v41-r198`)

- **GIS QA (`docs/product/diagrams/{database-er,technical-architecture}.drawio`, `backend/src/scheduler.js`, `backend/test/gis-qa-integrity.test.js`):** Added the 4 missing v25–v29 schema columns (`posts.youtube_title`, `posts.recycle_until`, `share_links.review_binding`, `share_links.review_scope`) to `database-er.drawio` (`70` vertices, `25` edges, `0` overlaps/overflows/dangling edges), synced `technical-architecture.drawio` (`sw.js r198`, `v30`, `10 Direct + BulkPublish MCP`), verified `website/platform-icons.svg` (`17/17` referenced symbols), and closed the Temporal CRS impossible-date rollover (`2026-02-30`) in `resolveDirectConnection()`.
- **Model QA Pass #2 (`whatsapp-tool/apps/api/src/ai/{grounding,providers,payments.service}.ts`, `campaigns-ai.js`, `backend/src/app.js`, `app.js`, `backend/test/model-qa.test.js`, `whatsapp-tool/apps/api/tests/ai.test.ts`):** Closed attached-currency (`Rs1500`/`PKR2500`/`1500PKR`/`5percent`), Pakistani/Urdu magnitude (`2 hazar`, `1.5 lakh`, `ہزار`/`لاکھ`/`روپے`), and Unicode-digit (`۵۰۰۰`) firewall bypasses in M1/M3; added Pakistani `"/-"` OCR amount parsing (`"Rs. 1,700/-"`); closed cross-SIM/cross-`waId` payment screenshot replay fraud, `Ref:` substring false positives (`1234` vs `12345678`), unparseable `transactionTime` fall-through, and ambiguous multi-order ties in M2; removed untrusted `incoming` customer text from Ollama `groundedRef` and fixed non-word `$`/`€`/`£`/`%` phone-lead false positives in M3; and eliminated bare-`"@"` platform-total double-counting across `GET /api/analytics/summary` and browser `analyticsRollup()` in M4.
- **Workflow Architect 75/75 Zero-Missing & W-47/W-27/W-63 Remediation (`docs/workflows/`, `backend/src/{direct-publishers,scheduler,connect-team,app}.js`, `whatsapp-tool/apps/api/src/ops/ops.routes.ts`):** Created 5 build-ready tree specs (`WORKFLOW-direct-zero-audit-publishing.md`, `WORKFLOW-analytics-summary-exports-and-refresh.md`, `WORKFLOW-hosted-shell-and-website-handoff.md`, `WORKFLOW-operator-cli-mcp-and-companion-ops.md`, `WORKFLOW-youtube-comments-and-manual-inbox.md`) bringing `REGISTRY.md` to **75/75 Approved (`0` Missing)** at `PRAGMA user_version = 30`. Added public-DNS SSRF blocking (`isPrivateOrSpecialIp()` + `verifyPublicDnsHost()` -> `ssrf_blocked`) and `onBeforeSend` point-of-no-return hold in `direct-publishers.js`/`scheduler.js`; passed `opts` through `duePosts()` and fixed `resolveTokenKey()` to honor `TOKEN_ENCRYPTION_KEY`; canonicalized all 10 direct platform aliases + `BEGIN IMMEDIATE` in `POST /api/connections/direct` and added personal multi-workspace direct ambiguity rejection; upgraded `POST /api/analytics/refresh` to `BEGIN IMMEDIATE`; and hardened Companion `/audit` float `limit` (`Math.trunc`) and `/ready` `ping().catch(() => false)`. Bumped `sw.js` to `omnisocial-v41-r198`. Full report: [`QA-TRIFECTA-AUDIT-2026-12-17.md`](QA-TRIFECTA-AUDIT-2026-12-17.md).

## Dec 17 — Live browser & GIS QA polish pass: 1024px header fit, desktop Compose Account select clearance & diagram sync (`omnisocial-v41-r196`)

- **Website 1024px–1120px header overflow fix (`website/editorial.css`):** Live browser QA on `https://asaddev42.github.io/OmniSocial/website/` confirmed clean 3D `#studio-3d` CanvasTexture cards & orbital bead alignment (`data-webgl-ready="true"`, 4 modes, Pause/Play, Light/Dark, `0` console/network errors), and caught a `13–16px` horizontal header overflow clipping the `"Open OmniSocial"` button at `1024px–1027px`. Added a compact `@media (min-width: 981px) and (max-width: 1120px)` header rule keeping all 6 desktop links + CTA cleanly inside the viewport with `> 85px` margin and zero change at `>= 1280px` or `<= 980px`.
- **Desktop Split Studio Compose `Account` `<select>` clearance (`workspace.css`):** Live browser QA on `https://asaddev42.github.io/OmniSocial/` at `1280×900` caught `"No account selected"` truncating mid-word (`"No account selec"`) over its dropdown chevron because `.composer-main` (~`29rem` wide) stayed above the `26rem` `@container` wrap point. Combined `fc9427c`'s widened 3-column ratio (`minmax(9.5rem, .85fr) minmax(12.5rem, 1.35fr) auto`) with `@container(max-width:32rem)` so `Account` renders unclipped beside `Add account` at `1280px` and wider viewports alike.
- **Diagram & 3D stage cleanup (`docs/product/diagrams/technical-architecture.drawio`, `tools/three-stage/src/index.js` → `website/three-stage.js`, `sw.js`, `backend/test/gis-qa-integrity.test.js`):** Synced `technical-architecture.drawio` SW cache label to `sw.js r196`, removed unused `barOffset` and added `ctaEl.textContent` fallback in `highlightChannel()`, bumped `sw.js` to `omnisocial-v41-r196`, and locked all three invariants in `backend/test/gis-qa-integrity.test.js`.

## Dec 17 — Unified Workflow Architect audit, 75-workflow registry, 11 build-ready specs & full-stack reliability remediation (`omnisocial-v41-r193`)

- **Workflow Registry & Build-Ready Specs (`docs/workflows/`):** Unified the 4-view cross-referenced **75-workflow master registry** (`REGISTRY.md` — By Workflow, By Component, By User Journey, By State), codebase discovery audit (`DISCOVERY-AUDIT.md`), and **11 build-ready workflow tree specifications** (`WORKFLOW-scheduled-publishing.md`, `WORKFLOW-auth-and-account-lifecycle.md`, `WORKFLOW-team-posts-and-client-review.md`, `WORKFLOW-oauth-connections-and-key-rotation.md`, `WORKFLOW-whatsapp-shared-inbox-and-companion.md`, `WORKFLOW-personal-sync-backup-and-modules.md`, `WORKFLOW-post-publishing-scheduler.md`, `WORKFLOW-auth-workspace-lifecycle.md`, `WORKFLOW-personal-sync-and-backup.md`, `WORKFLOW-whatsapp-inbox-bridge.md`, `WORKFLOW-sites-and-frontend-modules.md`).
- **Backend Scheduler, Publishers, MCP, CLI & Auth/Sync fixes (`backend/src/{scheduler,server,repeat-drafts,carousel-references,youtube-comments,direct-publishers,app,connect-team,billing-test,whatsapp-inbox,db,load-env,rotate-keys}.js`, `backend/mcp-server.js`):**
  - Made scheduler post publication (`publish_queue='published'` + `posts='posted'` + Personal `sync_version` bump) atomic inside `BEGIN IMMEDIATE` with millisecond `updated_at`, guarded `catch` against overwriting `published` or `delivery-verification-required:` holds, deleted unsubmitted claims on channel-hold races instead of writing spurious `copy_paste`, classified explicit provider failure JSON as `provider_error`, added `startScheduler().stop()` graceful drain on `SIGTERM`/`SIGINT`, and enforced `postClock.problem()`, `WhatsApp Business` feed block, and `pendingDelivery()` in `mcp-server.js`.
  - Hardened `direct-publishers.js` (WordPress ignores OmniSocial queue statuses `ready`/`review`/`posted` on `post.status`, Telegram routes video URLs to `sendVideo` and classifies HTTP 200 non-JSON as `invalid_response`, camelCase `platform_meta` fallbacks), `rotate-keys.js` (atomic `BEGIN IMMEDIATE` rollback on any failure + CLI `exit 1`), and `load-env.js` (Windows CRLF multiline quoted values with inline comments).
  - Closed auth/RBAC & concurrency gaps: `asyncRoute` Express 4 error wrapping across all async routes, canonicalized `Bearer` case & share-token whitespace in rate-limit keys, canonicalized `PUT /api/posts/:id` status before editor RBAC guards (plus blocking unassigned `author_id IS NULL` edits and `posted` demotions), forced `feedback_only = 1` on reassigned share links + cleared `post_carousel_originals`/`post_carousel_references` + sanitized sole-owner dissolved workspaces in `DELETE /api/auth/me`, preserved `NULL` analytics metrics and enforced `pendingDelivery` lock in `POST /api/sync`, wrapped `POST /api/outreach/opt-outs`, `POST /api/share/:token/comment`, and `PUT /api/workspaces/:id/members/:memberId` in `BEGIN IMMEDIATE` (with `sync_version` bump on closed outreach), rotated `invite_revision` on pending invite role changes & returned `409 invite_cancel_required` on `DELETE /members/:inviteId`, checked post-fetch deletion (`404`) + optimistic lock (`access_token_enc`/`token_expires_at`) on connection refresh, pre-checked `THREAD_META_LIMIT` before mutating WhatsApp companion on takeover, checked ownership (`403`) in Stripe checkout, and pre-validated non-empty `templateName` for WhatsApp template replies.
- **WhatsApp Companion fixes (`whatsapp-tool/apps/api/src/`):** Preserved `botMuted`/`handed_to_owner` across inbound messages and automated sends (`preserveBotMuted: true`, `isAutoSend: true` mid-TTS re-check) and reset `handed_to_owner -> open` on unmute; dropped unparseable OCR dates cleanly before `TIMESTAMPTZ` persistence; prevented stub PK collisions across restarts via `persistOutboundMessage()`; prevented `OrderStatusSyncService` from regressing concurrent `markPaid()`; wrapped all `store.routes.ts` handlers in `forwardErrors` (with `POST /orders/:id/transition` audit & `OrderError` recovery in checkout confirm); hardened IPv6 SSRF ranges, cross-origin write redirects, and `createSafeFetch` + `AbortSignal.timeout` across AI/store/WhatsApp HTTP clients; pinned `WhatsAppCatalogService.resync()` catalog ID/pagination host; stopped echoing `wat.auth.*` JWT subprotocols on WS upgrade; added `/internal` to `API_PREFIXES`; returned `400` on non-string auth/inbox bodies; and added strict `mediaId` validation.
- **Frontend SPA & module fixes (`app.js`, `sites-funnels.js`, `whatsapp-inbox.js`, `composer-media.js`, `contacts-crm.js`, `campaigns-ai.js`, `competitors.js`, `shell-chrome.js`, `theme.js`, `sw.js`):** Fixed Sites & Funnels version snapshot/restore (`{ name, domain, pages }` and legacy arrays), wired `window.recordBackupBaselineKey` / `window.recordBackupBaseline` across all personal backup modules (with Node-safe `typeof window` guard) and hydrated `PLATFORMS` on `sm-accounts-list` restore, refreshed WhatsApp threads after template replies while preserving concurrent typing (`userKeptTyping`) + checked CRM save, fixed OPFS orphan cleanup + evicted library binary cleanup + Library compose guards in `composer-media.js`, enforced `save()` checks + 2,000 cap + deduped timeline sync in `contacts-crm.js`, kept `OmniOverviewGrowth.refresh()` read-only in `campaigns-ai.js`, added `postActionBusy` lock + post-await index re-resolution in `delPost`, `withBusy` + workspace re-checks + direct local cleanup on `delete-account-btn`, `personalQueueWriteAllowed()` on queue mutations, `"Refresh"` SW update action, `AbortController` + sequence guard on share view, and `#s-composer.active` setup-gate checks. Bumped `sw.js` to `omnisocial-v41-r193`.
- **Verification & boundaries:** Verified **`619/619`** backend Node tests (`0` failed, including all 21 workflow regression tests across `backend/test/workflow-architect-fixes.test.js` `WF-A1`–`WF-D2` and `backend/test/workflow-audit-fixes.test.js` `WA-01`–`WA-09`, plus `workflow-optimization.test.js` and `frontend-regression.test.js`), **`227/227`** WhatsApp companion Vitest tests (`17/17` files, including both `workflow-architect-fixes.test.ts` and `workflow-audit-fixes.test.ts`) + `0` typecheck errors across all 3 workspaces, `smoke:carousel-release`, `openspec validate --all --strict` (`163/163`), `qa_approved_identity.py` (`13` frozen assets, `15` pages, `2` manifests), and `node scripts/workflow-gate.mjs --ci` (`6/6` passed; `index.html = 69,639 / 70,000` LF bytes, `87` SW assets verified). Approved brand marks, Calendar layout, and white-first `shadcn/ui` tokens remain untouched; live third-party provider credentials and hosted staging remain separate gates.

## Dec 17 — Independent EvidenceQA audit, Compose toast clearance & mobile 44px touch-target fixes (`omnisocial-v41-r191`)

- **App toast clearance & mobile readability (`app.css`, `shadcn.css`, `backend/test/frontend-regression.test.js`, `sw.js`):** Lifted desktop `#toast` cleanly above Compose's sticky `.composer-review` dock when `#s-composer.active` is showing (`overlapsBtn: false`, `overlapsBar: false`), and kept mobile `#toast` inset (`left: 16px; right: 16px`, `358px` wide inside `390px`) so notifications never clip off-screen or wrap into narrow columns. Bumped `sw.js` cache to `omnisocial-v41-r191`.
- **Website mobile touch targets & harmonized tokens (`website/editorial.css`, `website/index.html`):** Harmonized `--mc-*` marketing tokens onto OmniSocial's locked white/Graphite/violet design system (zero neon lime/orchid clash, zero dashed conic rings), removed `loading="lazy"` collapse on `#tour-compose` / `#tour-outreach`, expanded `compare.html` `#compare-options` into a full-width 3-column grid, and raised all mobile interactive controls (`.mobile-menu > summary`, `.theme-btn`, `.editorial-open`, `.tour-picker button`, `.mc-pf-btn`, `.mc-strip-more`, `.zoom-shot`, `.home-demo .demo-tab`, `.home-demo .tagbtn`, `.try-quick-pills button`, `.studio-3d-channels button`) to `min-block-size: 44px` under `<= 650px` / `<= 400px` while keeping `320px` header right edge at `310px` (`0px` horizontal overflow) and preserving locked `#pricing.plans`, `#cal`, and desktop layout untouched.
- **Scope boundary:** Verified locally on the final `main` tree via Playwright/Chromium (`1440/768/390/320` Light & Dark) plus backend regression suites, OpenSpec strict validation, and identity freeze (`13` assets). Real Safari/iOS devices, screen-reader AT, and hosted provider publishing remain separate gates.

## Dec 17 — Platform workflow overhaul: in-app fixes, direct publishing & Git/Jira/CI governance (`omnisocial-v41-r190`)

- **Critical in-app workflow fixes (`sites-funnels.js`, `app.js`, `workspace.js`, `shell-chrome.js`, `contacts-crm.js`, `campaigns-ai.js`):**
  - Fixed Sites & Funnels version rollback (`sanitizeSiteVersion` now preserves sanitized page-array and legacy object snapshots instead of stripping them to `null`), preserved custom `proof`/`cta` blocks during `generateLinkInBio()`, and added checked `save()` rollback across create/delete/mode/variant/block mutations.
  - Fixed Personal JSON backup restore (`importData`) false cross-tab abort after same-tab edits by wiring `recordBackupBaseline()` across `store.set()`, theme toggle, and all module saves, and refreshed all modules immediately after restore.
  - Repaired 3 broken `OmniTasks` quick-jump / `Ctrl+K` selectors (`Schedule`, `Notes`, `Preview`) and fixed header notifications (`isOverdueReadyPost` instead of nonexistent `isOverduePost`, exact Queue post scroll/focus, Campaigns Ads tab switch, and Contacts `openContact()`).
- **Module, sync & queue workflow hardening (`whatsapp-inbox.js`, `composer-media.js`, `competitors.js`, `app.js`):**
  - Fixed WhatsApp Inbox `humanTakeover` server hydration, confirmed-reply timeline refresh while typing, `saveManualSource()` contact saving, workspace-scoped `sm-wa-thread-meta`, phone-like test lead capture, and `#nav-whatsapp` open/unread badge.
  - Hardened Contacts CRM capacity/save checks and added local WhatsApp sync; removed unconfirmed delete from Compose media picker (`V-13`), added confirm + checked `saveLibrary()` before removing binaries in Library, and guarded `[data-lib-compose]` during active queued post edits.
  - Added `localizeServerError()` in `beFetch()` / `retryPublish()`, cross-account browser-only module warning in `backendPull()`, inline connection health badges in `#s-accounts`, wired `Refresh token` in `#s-connect`, added `Edit post`/`Copy caption` quick actions on delivery failures, hardened `bulkAdd()`, routed `n` to `openNewPost()`, and removed dead `cycleOutreach`.
- **Zero-audit `$0/mo` direct publishing wired (`backend/src/connect-team.js`, `backend/src/scheduler.js`):**
  - Exposed `GET /api/connections/direct/capabilities` and role-checked (`owner`/`admin`) `POST /api/connections/direct` with AES-256-GCM encrypted credentials (`provider = 'direct'`), and wired `backend/src/direct-publishers.js` into `scheduler.js` under the same pause/resume, stale-post, atomic preflight, and `VERIFY_DELIVERY_PREFIX` double-send guards (tested end-to-end with zero `BULKPUBLISH_API_KEY`).
- **Git, Jira/Issue traceability & CI workflow engine (`.githooks/`, `scripts/`, `.github/`, `docs/WORKFLOW.md`, `CONTRIBUTING.md`):**
  - Added pure-Node cross-platform `scripts/git-policy-check.mjs`, `scripts/workflow-gate.mjs` (`--fast`/`--ci`/`--full`), `scripts/setup-hooks.mjs`, tracked `.githooks/{commit-msg,pre-push}`, PR/Issue templates, `CODEOWNERS`, `dependabot.yml`, `pr-hygiene.yml`, and upgraded `backend-checks.yml` (npm cache, `workflow_dispatch`, expanded paths, safe `main` concurrency, `windows-latest` parity, and full WhatsApp `@wat/shared` + `@wat/api` + `@wat/web` builds).
  - Fixed `.gitattributes` (LF for `.ts/.tsx/.yml/.yaml/.sql/.drawio`, CRLF for `.cmd/.bat`, explicit binaries), `.vercelignore`, `.gitignore`, `.editorconfig`, `.nvmrc`, Windows-safe `backend/package.json` `test:user100`, honest `whatsapp-tool` `lint`, `update-sitemap.py`, `make-images.py` frozen-icon guard, and Windows temp-path QA scripts; bumped `sw.js` to `omnisocial-v41-r190` and added strict OpenSpec change `openspec/changes/optimize-platform-workflows/`.
- **Scope boundary:** Automated Node backend tests, direct-publishing mocked-transport end-to-end test, carousel release smoke, WhatsApp companion build/typecheck/tests, `workflow-gate --full`, and live local browser check verified on disk; live external provider sends and hosted backend deployments remain separate staging gates.

## Dec 17 — Unified Agency Studio Split Compose, Overview Bento & 19-Channel Interactive 3D Hub (`omnisocial-v41-r189`)

- **App workspace flow & UX (`tools/ui/layout.css` → `shadcn.css`, `sites-funnels.js`):** Combined PR #116's ergonomics (1-click quick platform pills, clickable Overview onboarding steps, `Post status` count badges) and PR #117's anti-boxy de-nesting + security hardening with Split Studio Compose (`>= 920px` left writing canvas + sticky right Live Preview & compact 2-column Schedule inspector + sticky translucent bottom `Review and save` dock + styled `#p-media-file::file-selector-button` + 2-column Templates grid), Overview 2-column Bento at `39rem` + aligned 5-card mobile KPI grid, single-row Queue desktop toolbar (`>= 1040px`), quieted first-visit Entry sidebar, Sonner bottom-right `#toast` lifted cleanly above Compose's dock, removed `:user-invalid` red-border flash on cleared `#p-text`, and removed the false `1` badge on `Sites & Funnels` when no site snapshot is saved. Bumped `sw.js` to `omnisocial-v41-r189`.
- **Verification & honest boundaries:** Verified full backend Node test suite (`588/588`), `qa_approved_identity.py` (13 approved assets), `index.html` LF byte size (`69,639 < 70,000`), and real Chromium visual + E2E QA across `1440×900`, `1024×768`, and `390×844` (Light & Dark modes) with zero console/network errors and zero horizontal overflow. Browser-only drafts stay local and never auto-publish; Voice & Audio remains on hold.

## Dec 17 — End-to-end flow, UX, UI & interactive 19-channel 3D studio upgrade (`omnisocial-v41-r188`)

- **Public website flow, UX, UI & 3D stage (`website/index.html`, `website/three-stage.{js,css}`, `tools/three-stage/src/index.js`, `website/website.js`):**
  - Cleaned up `#hero-3d-canvas` so it runs on desktop (`> 980px`) only as a low architectural perspective floor grid below headline copy (zero overlap on desktop or `390px` mobile), preserving exact `Euler` bead rail alignment, `WEBGL_lose_context` cleanup, RAF-throttled `ResizeObserver`, and `bfcache` (`pageshow`/`pagehide`) lifecycle safety.
  - Upgraded `#studio-3d` with an interactive **19-channel spotlight legend strip** (`[data-stage-channel]`) that scales and halos the selected 3D satellite node while reporting each platform's character limit and honest publishing boundary, plus a context-synced `#studio-3d-cta` deep-link into OmniSocial (`Calendar`, `Compose`, `Post Queue`, `Outreach`, or per-platform preview).
  - Integrated seamlessly with the Metricool-inspired public website redesign and 19-platform SVG logo sprite (`website/platform-icons.svg`, keeping `website/pricing.html` `#pricing.plans` untouched): added 1-click quick platform pills synced with `.mc-platform-strip` and `#try-platform`, live CSP-safe character-limit progress meter (`#try-meter`), clickable 4-step `#client-example` stepper with live status pill + Instagram SVG mark, and calm closing `.home-cta-band`.
- **Browser workspace ergonomics (`tools/ui/layout.css` → `shadcn.css`, `app.js`, `workspace.js`, `sw.js`):**
  - Anchored `#toast` bottom-right on desktop (automatically lifted above Compose's sticky dock when `#s-composer` is active) and cleanly above `#bottomnav` on mobile so notifications never obscure action buttons.
  - Combined cleanly with PR #117's anti-boxy de-nesting layer (`48×48` `#s-entry` icon badge, borderless `.task-links`, flat card dividers) and backend/WhatsApp security hardening: added desktop capability checkmarks to `#s-entry` (buttons at `577px` on `800px` height and `index.html` at `69,639` LF bytes), turned Overview's 3 onboarding steps into clickable action buttons with a `"Write your first post"` primary button, added live `tabular-nums` count badges to Overview's `Post status` rows, added 1-click quick platform pills and a bottom-docked desktop `"Review and save / Add to queue"` bar to Compose, balanced `#q-toolbar` (`#q-workspace` reduced from ~750px full-row stretch to `168px`), and formatted `.empty` headings cleanly across sections while leaving `#s-calendar`, `brand/*.svg`, and locked tokens untouched. Bumped `sw.js` to `omnisocial-v41-r188`.

## Dec 17 — Metricool-inspired public website redesign & 19-platform SVG logo system (`omnisocial-v41-r186`)

- **Public marketing redesign (`website/editorial.css`, `website/features-workflows.css`, all 10 `website/*.html`, `website/website.js`):** Rebuilt the public website system in Metricool-inspired color-blocked rhythm adapted to OmniSocial's violet/plum tokens while keeping all `--press-*` aliases locked to app tokens, preserving PR #115's Three.js hero layer and `#studio-3d` stage plus GIS QA metadata/SW fixes (`f1e8883`), and leaving `website/pricing.html` (`section#pricing.plans`) byte-for-byte untouched via `:not(.plans *)` guards.
- **Authentic platform SVG logo sprite (`website/platform-icons.svg`, `sw.js`):** Added a self-hosted 17-symbol SVG sprite covering all 19 OmniSocial destinations (zero external CDNs, strict CSP, cached in `sw.js` `omnisocial-v41-r186`). Upgraded the homepage platform strip into an interactive single-row logo bar wired directly to `#try-form` and live preview cards, added real SVG logos across `#try-card`, `#client-example`, `.home-workflows` Bento bubbles, `#panel-queue`, all 19 `platforms.html` `.pf-badge` cards, and `publishing.html`'s route legend, plus Lucide icons on `features.html` `.workflow-nav` and `compare.html` `.task-index`.
- **Craft & consistency polish (`unslop` by Damir Sokolovsky `@heydamir`, CC BY 4.0 + `agency-ui-finish-gate-reviewer`):** Fixed hero `<h1>` typography consistency (`.home-title-detail` exact `1em` parity with `Plan your social week.`), unified all 5 heading scale tokens (`--press-type-title`, `--press-type-detail-title`, `--press-type-section`, `--press-type-chapter`, `--press-type-card`), replaced boxed active nav underlines with soft violet pills, removed Chromium `::picker-icon` double arrows, fixed dark-mode Orchid Bento contrast, and eliminated `390px` (`.pv-profile` flex-wrap) and `320px` header overflow.
- **Scope boundary:** Verified locally in headless Chrome (`1440/981/390/320` Light & Dark, 16 visually inspected screenshots, `0` console/network errors, `585/585` backend tests, `qa_approved_identity.py` pass). Real Safari/iOS devices and hosted production checks remain separate gates.

## Dec 17 — Independent Model QA audit & remediation (AI grounding, payment verification, DM/competitor matchers & analytics parity)

- **Model QA audit scope (`docs/product/QA-MODEL-AUDIT-2026-12-17.md`):** Audited all 5 AI, classification, scoring, and analytical models across OmniSocial and its WhatsApp companion (M1 WhatsApp AI retrieval & hallucination firewall, M2 payment screenshot verification classifier, M3 Campaigns AI DM safety/FAQ/trigger/lead/Ollama pipeline, M4 analytics rollup & prior-period parity, M5 Competitor Playbook & tiered channel pricing).
- **WhatsApp AI & Payment Verification hardening (`whatsapp-tool/apps/api/src/ai/{grounding,assistant,providers,payments.service}.ts`, `tests/ai.test.ts`):** Closed hallucination firewall bypasses (suffix currency, `%`, magnitude shorthand `2k`/`2.5k`, negative prices, and `#HEX` order-ID digit leaks — raising recall from `30.0%` to `100.0%` and cutting leak FNR from `70.0%` to `0.0%`), re-ran `validateGrounding` on owner-edited `text_reply`/`photo_match` drafts, added balanced-brace JSON extraction + positive OCR amount & finite vision confidence sanitization, improved RAG-lite retrieval (`37.5% → 100.0%` including Roman Urdu `qeemat`/`kitne ka hai`, plurals, short size tokens, word-boundary FAQ tags, and explicit 4th-order lookups), and hardened `PaymentsService` against currency mismatches (`PKR` vs `USD`), suboptimal multi-order tolerance ties, duplicate approved-screenshot replays, and non-positive OCR amounts.
- **Browser AI DM, Analytics & Competitor model fixes (`campaigns-ai.js`, `backend/src/analytics-report.js`, `backend/src/app.js`, `app.js`, `competitors.js`, `backend/test/model-qa.test.js`):** Fixed `"no! thanks"` opt-out punctuation gap, replaced substring matching in DM FAQ/trigger matchers and Competitor `isPillarCovered` with word-boundary/inflection/stopword-aware scoring (`0.0%` FPR down from `80–100%`), hardened lead phone extraction against ISO/dotted dates and budgets/order numbers (`0.0%` FPR down from `83.3%`), added post-generation commercial-claim fallback guard on local Ollama drafts, made `reportMetrics(rows)` sort-invariant on same-date canonical handles (`0.0%` delta down from `25.0%`) with `normalizeHandle()` overlap filtering, normalized legacy undefined `.source` in `analyticsPriorPeriod`, and aligned `competitors.js` same-date `sm-stats` tie-breaking with `app.js`.
- **Verification (`585/585` backend tests + `217/217` WhatsApp companion tests + `0` typecheck errors + `qa_approved_identity.py`):** All existing contracts, design tokens, approved identity, Calendar layout, and public marketing pages remained untouched. Live third-party HTTP LLM/OCR provider staging verification remains separate.

## Dec 17 — GIS QA audit remediation (spatial 3D alignment, temporal CRS, 25-table ER topology & metadata currency, `omnisocial-v41-r185`)

- **Geographic GIS intake boundary:** Verified `0` geographic GIS layers (`.geojson`, `.shp`, `.kml`, `.gpx`, `.tif`, `.mbtiles`, PostGIS) in the repository and confirmed `Permissions-Policy: geolocation=()` intentionally disables browser geolocation. Executed all 3 GIS QA phases across OmniSocial's spatial/3D geometry, Draw.io diagram topology, SQLite schema completeness, temporal CRS (IANA time zones / DST), structured metadata/temporal currency, and offline cache/live GitHub Pages delivery.
- **Spatial & 3D WebGL geometry fixes (`tools/three-stage/src/index.js` → `website/three-stage.js`):** Replaced mismatched bead orbit math (which previously produced positional RMSE `0.7951` / max `1.1168` units on `innerRail` and RMSE `0.9872` / max `1.4036` units on `outerRail`) with exact `Euler` rail transforms (`0.0000` RMSE on both rails), cached `canUseWebGL()` and released the probe context via `WEBGL_lose_context`, and fixed `initHeroBackdrop`'s `prefers-reduced-motion` listener to hide `#hero-3d-canvas` even when scrolled out of view (`rafId === 0`).
- **Temporal CRS guard (`backend/vendor/post-clock.js`):** Blocked silent host-OS timezone fallback when `zone` is `undefined`, non-string, blank, or whitespace-padded so `classify()` and `problem()` fail closed (`invalid`) deterministically across environments.
- **Schema completeness & ER topology (`docs/product/diagrams/database-er.drawio`, `technical-architecture.drawio`, `docs/product/diagrams/README.md`):** Added the 2 missing persistent SQLite tables (`idempotency_keys` with FK edge to `users.id`, and `rate_limits`) so `database-er.drawio` matches `25/25` persistent tables in `backend/src/schema.sql` + `backend/src/db.js` with `0` duplicate IDs, `0` dangling edges, `0` vertex overlaps, `0` child overflows, and `0` edge crossings; synced `sw.js r185` label in `technical-architecture.drawio`.
- **Metadata currency & offline cache sync (`update-sitemap.py`, `sitemap.xml`, `website/index.html`, `manifest.webmanifest`, `sw.js`, `backend/test/gis-qa-integrity.test.js`):** Updated `update-sitemap.py` to derive `<lastmod>` from git commit dates (with mtime fallback), regenerated `sitemap.xml` (`2026-12-17` for updated `website/` pages), synced `website/index.html` JSON-LD `dateModified` to `2026-12-17`, split `manifest.webmanifest` `"any maskable"` icons into separate `"any"`/`"maskable"` entries with `"planner"` wording parity, added `website/` directory route refresh to `sw.js` (`omnisocial-v41-r185`), and locked all invariants in `backend/test/gis-qa-integrity.test.js` (`582/582` backend tests passing).

## Dec 17 — Spec-driven planning upgrade & website Three.js 3D architectural stage (`omnisocial-v41-r184`)

- **Upgraded planning & diagram stack:** Added Spec-Kit foundation (`.specify/memory/constitution.md`, `.specify/specs/001-website-threejs-3d/{spec,plan,data-model,tasks}.md`), strict OpenSpec change (`openspec/changes/website-threejs-3d-stage/`, validated with `openspec validate --strict`), Superpowers TDD plan (`docs/superpowers/plans/2026-12-17-website-threejs-3d-stage.md`), editable Draw.io diagrams (`docs/product/diagrams/{user-flows,technical-architecture,database-er}.drawio` covering all 25 verified SQLite tables), and upgraded `tools/product-workflow/README.md` with Skill Router, Spec-Kit, Draw.io, and Excalidraw gates.
- **Self-hosted Three.js 3D website animation (`tools/three-stage/`, `website/three-stage.{js,css}`, `website/index.html`, `sw.js`):** Built a zero-CDN, strict-CSP (`script-src 'self'`) Three.js 0.183.2 bundle (`website/three-stage.js` + `vendor/three/LICENSE`) adding a whisper-quiet architectural 3D hero depth layer behind `.home-intro` (zero height shift; `#tour-calendar img` stays at `y = 43`) and an interactive 4-mode **3D Studio Hub** (`#studio-3d`: Week calendar, 19 channels, Queue & review, Brand outreach) placed after `.home-workflows`. Reads live Light/Dark CSS tokens without changing `DESIGN-SYSTEM.md`, `design-tokens.css`, `shadcn.css`, `brand/*.svg`, `index.html`, or any of the 9 detail website pages. Cached non-blockingly in `sw.js` `WEBSITE_PROOF` (`omnisocial-v41-r184`).
- **Scope boundary:** Local static/headless Chrome verification only (`578/578` backend Node tests + `qa_approved_identity.py` + `openspec validate --strict` + headless Chrome `320/390/768/1440` Light/Dark/reduced-motion); Safari/iOS WebGL and hosted production deployment remain separate verification gates.

## Dec 16 — Full-stack audit remediation (security, data safety, WCAG AA contrast & shadcn/ui polish)

- **Local data safety & backup coverage (`app.js`, `composer-media.js`, `whatsapp-inbox.js`):** Expanded `localDataTotal()` to include all 9 local module keys (`sm-contacts`, `sm-competitors`, `sm-sites`, `sm-campaigns`, `sm-ai-dm`, `sm-wa-local-threads`, `sm-wa-saved-replies`, `sm-media-library`, `sm-ideas`), stopped `whatsapp-inbox.js` from auto-writing default saved replies to `localStorage` on initial read, added `sm-wa-saved-replies`, `sm-wa-thread-meta`, `sm-signatures`, and `sm-streak-goal` to personal backups, and added best-effort `omnisocial-media-v1` IndexedDB/OPFS cleanup on local reset / account switch.
- **Frontend security hardening (`app.js`, `sites-funnels.js`, `contacts-crm.js`, `website/website.js`):** Restricted `[data-dyn]` CSSOM writes to an explicit safe property allowlist, hardened `validateBackupPreferences()` to sanitize primitive/array/object fields across all `extra` keys, locked `#site-preview-frame` to `sandbox=""` with a strict preview CSP meta tag and escaped `</style>` exports, sanitized loaded `sm-sites` numeric/text fields, and neutralized CSV formula characters in `contacts-crm.js`.
- **WCAG AA contrast, destructive cues, headings & polish (`tools/ui/layout.css` → `shadcn.css`, `app.css`, `index.html`, module JS, `website/*`):** Raised dark-mode accent contrast to `#a78bfa` (`>= 5.90:1`), strengthened `.ghost` borders (`>= 3:1`), fixed destructive `.ghost.danger-text` red styling in both themes, upgraded Contacts/Competitors/Campaigns/Sites titles to `<h1>`, fixed heading hierarchy skips (`h1 → h2`), added `scroll-margin-top: 84px` for Settings/page titles, raised small target and mobile summary/button sizes (`>= 44px` mobile), removed unprompted `localhost:4000/ready` errors on `#whatsapp`, fixed `#theme-toggle` defaults/`aria-pressed`, updated `index.html` to `manifest-light.webmanifest`, synced `update-sitemap.py` + `sitemap.xml` (13 pages), refreshed `DESIGN-SYSTEM.md`, and bumped `sw.js` to `omnisocial-v41-r183`.

## Everyday navigation

The [everyday navigation review](EVERYDAY-UX.md) covers 17 app screens. Shared task shortcuts, workspace search, contact return, phone matching and FAQ filtering use existing routes and local state.

## Buyer audit follow-through

Implemented the first-use checklist, optional caption variants, client example, fee worksheet, delivery records and optional same-origin setup with owner-only Stripe test billing. See [the audit](BUYER-AUDIT.md) for pending production and customer evidence.

## Dec 16 — Shared shadcn/ui, channel estimates and first-use audit

The browser planner and marketing pages share locally generated controls, Geist and a white default. Local planning comes first. The public tour uses new example captures. Paid channel prices are estimates only. The [buyer audit](BUYER-AUDIT.md) records the remaining launch risks.

## Dec 16: SQLite cleanup on the minimum supported runtime

- An early refusal now closes its transaction on Node 22.13, which lacks the later SQLite transaction-state property. The stale invitation no longer leaves the next valid team request blocked, and real error paths in note cleanup and the scheduler keep their rollback guard. No schema or production data changed.

## Dec 16: Repeat limits, scoped review history, and truthful publishing handoff

- Optional Repeat through ends generation of repeat drafts in the post’s time zone. The last day is inclusive; existing posts and approval behavior do not change. It persists through SQLite, queue edits, Personal Sync, CSV and JSON.
- Queue opens one dated client review history at a time. Feedback stays with its original authorized workspace after a move. Account exports no longer expose authored Team records or delivery details after membership is lost. Older links without scope proof must be reissued; stored records are not erased.
- The public Publishing guide takes users to Account and sync. Synced Ready posts open their exact server delivery record rather than advertise an unavailable status action. Provider delivery is not claimed.

## Dec 16: Library working copies and Excel Analytics

- Rotate a supported original photo from its Library card and save a separate PNG copy. The Original is retained byte-for-byte, and the working copy can be selected in Compose without changing its caption or account. Unsupported, animated, oversized and unavailable originals are not silently substituted.
- Export the exact signed-in Personal Analytics preview to editable Excel, Markdown, or PowerPoint from one download control. Stale previews and unauthorized snapshots produce no file. Text stays text, and zero and unmeasured metrics remain distinct.
- Manual copy preserves the separate YouTube title when that network is selected, and keeps the complete Mastodon caption with clear instance-limit guidance. This does not relax the 500-character automatic scheduling default or claim a live instance limit.

## Dec 16: Stale Team links cannot replace a newer invitation

- Replace link protects the displayed revision just like Cancel invitation. If another manager replaces the link or the recipient accepts, stale confirmation leaves the new link or membership intact. Real API and 390/1440 Chromium exercised those changes with two sessions.
- The regression suite checks legacy Carousel fields after the additive YouTube-title migration, without hiding a changed value to count it as unchanged.

## Dec 16: Team cancellation cannot remove an accepted member

- Team’s Cancel invitation uses the displayed pending revision. A racing acceptance or link replacement leaves the current membership and link untouched. This never calls the generic member removal action, including against an older backend.
- API authorization, actual cancellation and replacement checks passed; two-width Chromium proved that joining while the dialog is open preserves the new Editor. No email was sent.

## Dec 16: Backup and restore rehearsal for the hosted rollout

- The backend operator CLI snapshots an explicitly selected SQLite file to a new private path without overwriting. It captures committed WAL data, verifies integrity and leaves the source untouched. The existing production-entry Carousel smoke now uses this same snapshot path with its scheduler off.
- Tested using disposable databases only; no production database, credentials or nonlocal provider were used. A durable hosted volume and coordinated worker/runtime deployment remain separate.

## Dec 16: YouTube title is saved separately from description

- Personal YouTube videos and Shorts can keep an explicit title through save, reopen, CSV/JSON and supported backend Sync. Upgrading SQLite adds an optional field without altering existing captions. Older sync snapshots cannot erase it; other sync sections still work.
- Explicitly titled posts are manual-only until a verified delivery contract exists. Team and provider delivery of titles are not claimed. Targeted demo tests use two isolated member scopes, a fresh user and no transport credentials or external delivery.

## Dec 16: Composer shows when an attachment is still saving

- Choosing a device file now shows a visible save state and prevents adding or updating a post before its device attachment and draft references are saved. Existing attachment and caption stay while saving. A storage refusal leaves the earlier saved record intact and does not pretend success.
- Confirmed the race with a real delayed/failing browser-storage transaction. Then updated older QA setup to test the genuine archived SQLite schema, wait for actual MCP output instead of killing slow subprocesses and assert actual Manual order behavior. No production data, provider or design assets changed.

## Dec 16: Shared WhatsApp notes and consistent companion identity

- Internal notes are saved to the workspace’s exact WhatsApp conversation. Editors and managers can hand off notes without sending them to a customer; a lost response can be retried without duplicates. Older private browser notes are not moved to the server. Authorized teammate access, removal and reload passed using two signed-in users at 390 and 1440px.
- Existing authenticated Assign, Take over, and Reply are reachable from allowed browser origins; a denied origin or method remains blocked. Preflight was tested only: no message or provider action was sent.
- The standalone companion uses the frozen OmniSocial mark and readable sign-in branding on small screens. Its production bundle and compiled asset paths were checked. The app’s approved design and primary assets are unchanged.
- This code adds SQLite schema v26. The hosted app, its database and live companion were not upgraded here. Back up the database and deploy the matching backend before enabling these app features with a real connection.

## Dec 16: Personal planning and report downloads

- In Library, edit an idea’s title, channel tag or notes while keeping its card, stage and unrelated rows; resolve stale or refused writes without silently discarding the edit, and retain the result through reload and backup/restore.
- In a scoped Personal Queue, bring a local draft to the front of that account’s manual draft order without moving dates, sending, or changing Ready, Team or synced rows. Undo checks the current list before reverting.
- Download editable PowerPoint tables from the exact signed-in Analytics preview. The real backend refuses a stale or mismatched preview and offers CSV for selections above the deck’s row limit. No real provider data, credentials or messages are needed.

## Dec 16: Rehearse the backend with the scheduler off

- Start the real Express/SQLite API with `OMNI_SCHEDULER_MODE=off` to check an isolated database without running scheduled publishing or renewal. Health reports the mode. Invalid mode stops before opening SQLite; absent mode preserves existing scheduling.
- The production entry point was tested using a disposable DB and no provider key: the same synthetic Ready item had no queue activity while off, and was recorded as manual fallback when restarted in default mode. This does not change the hosted configuration.

## Dec 16: Analytics compares the preceding 7 or 30 days

- Select an exact Analytics account or platform total to compare its latest in-range record with the latest matching same-source record in the previous equal-length window. The view shows both dates, zero versus missing and underlying 7-day snapshot semantics; it does not invent unavailable metrics.
- This update reads existing records locally. CSV, Markdown, PDF, provider refresh, storage and all-time views are unchanged.

## Dec 16: Connected channels can pause publishing without disconnecting

- Owners and admins can pause an exact eligible BulkPublish connection in Connection details. The server SQLite policy holds matching scheduled posts without claiming failed attempts; other accounts continue. It is not a styling-only toggle.
- Resume does not send missed work: set a future time for each missed slot. Disconnected aliases, an expired connection, workspace removal or owner transfer cannot drain held Personal slots. A provider request already handed off cannot be recalled.
- Demo evidence is local Node/Express, SQLite and synthetic provider responses. It is not a hosted deployment or real publication. For a hosted rollout back up the database and stop old scheduler workers before deploying the matching API, migration and worker together.

## Dec 16: Analytics can download the exact signed-in report as Markdown

- Preview report can download a Markdown file from the authenticated backend for saved Personal records. The API uses the same exact account, date and search/order scope as the existing Analytics CSV. A mismatch between the displayed and saved records tells the user to sync rather than silently export different numbers.
- This is a working Express/SQLite download, verified with isolated demo logins and supplied records (no external provider or hosted service). Local CSV and Print/PDF paths are unchanged. See [evidence](QA-ANALYTICS-MARKDOWN.md).

## Dec 16: Reorder several Instagram drafts at once

- Calendar feed preview now offers Move and shift for eligible nonadjacent Personal Instagram drafts. It shows every changed slot before saving, preserves all other drafts and media, keeps the two-draft Swap, and can undo while the saved snapshot is still current.
- It does not reorder Team, synced, Ready or published posts, and does not send anything to Instagram. The Calendar grid and approved identity are unchanged.

## Dec 16: Manual Inbox does not need a publishing provider

- A signed-in user can open the Personal browser log from Features without first connecting a publishing channel, when the browser data belongs to that session. Existing data for another or unconfirmed browser owner is not exposed or transferred.
- This remains a manually entered message log with no provider sends. The connected publishing flow, WhatsApp, workspace access and the existing backup/ownership recovery stay separate.

## Dec 16: The homepage sample week fits and YouTube preview is honest

- The public sample Calendar shows seven dates together when there's enough space, breaks into four and three rows at medium widths, and spans the last day on narrow viewports. Its mobile proof starts sooner; the actual product Calendar is unchanged.
- WhatsApp now sits outside the post editor's platform/caption sequence. The separate-tab route does not replace or submit the current draft. Verified with the mobile visitor flow and seven widths in both themes.
- YouTube video and Short previews show an optional first-line title suggestion, not a claim that the provider receives a title. More than 100 Unicode code points shows a warning without altering captions or drafts; real provider/title mapping remains open.

## Dec 16: Exact Queue accounts, safer drafts and Analytics recovery

- Queue can filter the exact platform, account and workspace. Near handles and caption mentions no longer substitute for account scope; switching scope clears the previous selection before bulk work.
- Compose Add account refuses a stale list rather than removing an account added in a different tab; retain the prior account and draft while the user recovers.
- Overview distinguishes New post from Continue draft in the current workspace, without replacing the existing draft or changing the protected edit path.
- In Analytics, older tabs cannot replace newer saved records or export an obsolete snapshot. Edit, Delete, Undo, CSV and print re-check freshness. Reload to see the newer data; unsaved edits stay in the form instead of being discarded.
- Mobile and desktop browser regressions, independent local backend/team scope, original identity and existing Calendar checked. Local data only, with no provider actions or marketing capability claims.

## Dec 16: Website and app speak the same design language

- Public marketing pages now read the app design tokens for neutral surfaces, text, buttons and controls. Removed the parchment/Georgia/violet stripe mismatch: light background #f7f7f5, dark #141415, system sans. The app and final logo are unchanged.
- Home now presents real Calendar/Compose/Outreach as one product panel above the real local draft editor. Features is a task workbench with five real, deep-linkable workflows and a no-JavaScript fallback, not a decorative product mockup.
- Shared check: 10 marketing pages at 320, 390 and 1440 in both themes; actual draft transfer and the Features actions, keyboard, Back/Forward and reduced motion checked separately. No hosted/provider readiness implied. See [next work](NEXT-WORK.md).

## Dec 16: Contact CSV imports report only saved rows

- Import CSV preserves existing contact records if the list cannot be read, changes during the import, or fails to save. Retry after resolving the error; the previous list stays intact. Per-network identity matching remains in place.
- Browser verification at 320/390/1440 covers corrupt storage, quota denial, external change, retry/reload and a list at the 2,000-contact limit. This is a local import fix, not hosted Contacts sync.

## Dec 16: Safer Calendar moves and a usable manual publishing guide

- Dragging a Personal Calendar post to another date, confirming an overdue move, and undoing an earlier move now leave a second tab’s newer saved edits alone. The Calendar layout, status, and controls stay the same. Reload before retrying an outdated move.
- The public Publishing guide puts manual and provider paths before the screenshot. Its actual local journey is Compose, set Ready, Queue, copy, then Mark as posted only after checking the result in the destination. On a 320px phone, the first Compose link moved up from y1063 to y564.
- Browser evidence: `scripts/qa_calendar_move_conflict.py` and `scripts/qa_publishing_guide.py`, including clipboard, safe cancel, reload and no real outbound delivery. No hosted accounts, permissions, or provider setup changed.

## Dec 16: Contacts preserves typed details until a save succeeds

- Add contact now keeps typed details and shows an inline reason when browser storage cannot read or save them. At 2,000 contacts it refuses a new entry without dropping another contact; a match can still update the existing record.
- Verified at 320/390/1440 in the local app, including retry, reload, existing cross-network identity behavior and the two manual source paths. This does not change hosted contacts or social delivery.

## Dec 16: Keep an older Accounts tab from replacing newer data

- Edit and Delete stop when another tab saved a newer account or a relevant note while the existing tab was open. Reload and review before retrying. A failed linked-note write rolls back rather than leaving a half-deleted account.
- Browser tests include normal name/profile changes, local marks and legacy notes, and the 320/390/1440 two-tab recovery paths. No hosted or provider permissions are affected.

## Dec 16: Show a real post before asking a visitor to decide

- Home starts with one Try a draft action and a more legible excerpt from the real Calendar. The working editor moved ahead of the link directory, about 795px earlier on the 390px test. Full screenshots remain under Enlarge.
- The approved logo and app Calendar layout are unchanged. See the [competitor comparison and browser evidence](QA-HOMEPAGE-VISUAL-HIERARCHY.md).

## Dec 16: Keep contacts separate by social network

- Contacts keeps the same handle on Instagram and TikTok separate unless exact email or phone independently identifies the same contact. Manual Inbox and CSV use the same identity rule; existing historical contacts are not guessed or split.
- Verification: `scripts/qa_contact_channel_identity.py`, including reload, CSV, Settings JSON backup/restore and 320/390/1440 responsive use.

## Dec 16: Preserve Personal Queue changes from a second tab

- In the browser planner, older Queue status changes, deletions, and undo actions now stop if another tab saved newer data. Reload before retrying. The other tab’s posts and dates are preserved rather than overwritten.
- This is protection against a stale saved snapshot, not atomic simultaneous editing, a Team/backend change, or social delivery verification. Replay with `scripts/qa_queue_action_conflicts.py`.

## Dec 16: Compare by the job, before the product image

- Compare starts with what a visitor needs to do: schedule posts, handle replies and approvals, track competitors, or publish a site. These describe current workable choices, not provider parity.
- Real Calendar and Accounts screenshots now sit beside the OmniSocial explanation. Six named alternative tools keep their official references; the page does not promise live provider capabilities in the browser planner.
- [Entry-choice QA](QA-ENTRY-CHOICES.md) documents the product route and browser check.

## Dec 16: One Add account editor in the Social accounts directory

- The directory uses one Add account action. Its editor includes all 19 platforms, handle, and optional exact HTTPS profile URL. Success returns to the specific account; cancellation returns to the button.
- Local account references are still distinct from a provider connection. Compose and Manual inbox keep their context-specific additions, and Connections still opens the exact account scope.
- [Entry-choice QA](QA-ENTRY-CHOICES.md) covers keyboard/touch, storage failure, concurrent tabs, and save/reload. This is one scoped browser fix, not hosted provider readiness.

## Dec 16: Choose the right setup from Pricing and Help

- Pricing puts the free browser planner and optional connected setup before the example screenshot. The local route drafts and copies a post without a sign-in; hosting and verified providers are separate. Competitor plans are alternatives, not OmniSocial add-ons.
- Help gives separate instructions for posting manually in a browser and using team/provider features on a server. Links take users straight to the relevant work area and preserve the existing #team-access link.
- [Entry-choice QA](QA-ENTRY-CHOICES.md) tracks browser-width evidence and the separate Accounts consolidation. This release does not enable a workspace server or any external sending.

## Dec 16: Clear local actions, saved state, and reachable menus

- Accounts: show the actual saved account even after a filtered search, open all Connections without stale filters, and refuse incorrect profile links rather than silently accepting a different destination.
- Team: distinguish this device's assignees from shared members. One edit form owns local role changes; mobile row actions remain reachable.
- WhatsApp: a local takeover is a test, never a live automation status. Storage failure reports retry without claiming a state change.
- Command search and profile menu: visible focus and scroll reset keep the actual keyboard target on screen. See the [ten-lane audit](QA-ANTI-SLOP-DEC-16.md).
- These are four scoped browser fixes. They do not close a parity area, prove provider access, or change the approved logo, app theme, or Calendar layout.

## Dec 16: Features redesign and clearer app navigation

- Public Features starts with five jobs, puts each readable product screenshot beside its task, and distinguishes manual planning from verified delivery. See the [official competitor and visitor review](QA-VISITOR-COMPETITIVE-REVIEW.md).
- Queue separates valid past-due Ready posts from published records, drafts, review, and uncertain delivery.
- The Overview metrics card offers one appropriate action. Empty goes to the actual entry form; populated goes to Analytics.
- Compose media replacement asks before removing a carousel; manual Contacts handoff checks the save; Competitors reads actual Analytics rather than guessing if a channel is inactive.
- The [ten-lane anti-slop review](QA-ANTI-SLOP-DEC-16.md) records its scope and evidence. Remaining routes and provider-only checks are not marked complete.

## Dec 16: Keep old preview links out of a text-only replacement

Replacing a website-to-Compose draft with text only could leave an older URL in its browser preview cache. On reload, the saved Personal draft's explicit blank media field now wins over that single cached preview URL. Real attached files, carousels, storage and Queue records are not deleted. The end-to-end browser regression covers prior URL → text only → reload, and a real PNG that must remain attached.

## Dec 16: Keep Personal Queue drafts distinct across reload

A restart or second tab with the same clock could reuse an existing draft's numeric ID and make the Queue refuse a later edit. The browser now skips IDs in loaded data and preserves existing valid IDs during backup restoration. Local Chromium checks cover the same instant across tabs, save and reload, exact edit/delete/undo, and import. This is the next scoped small fix after #50; it does not add an atomic cross-tab write lock, migrate old duplicated data, or close a broader feature track.

## Dec 16: Easier platform discovery and safer app navigation

- **Public website:** rebuilt Platforms as a searchable, filterable guide. The 18 posting destinations open their own sample preview; WhatsApp stays in its messaging workspace. No claim of new provider delivery.
- **App:** posting suggestions stay in the user's draft zone and wait for approval. The website trial protects existing Personal drafts and isolates recipients. Sites preview no longer consumes the app's Back/Forward history; preview and exported CTA behavior are verified separately. Overview's weekly goal and timing controls now meet the 44px touch target on phones.
- **QA:** [journey and release evidence](QA-PLATFORM-JOURNEYS.md). The 42 scoped small app fixes through PR #46 are a closed batch; this iteration adds four scoped app fixes and one public website redesign chunk. The four larger increments from PRs #47–49 are counted separately. All 21 broader capability tracks remain open; this is not hosted or live-provider readiness.

## Dec 16: Printable analytics and portable Ideas

- **Analytics:** Preview report opens a printable document with the same account, search, period, and observation order as CSV. Source, missing values, and recorded zeros remain distinct. Use the browser's Print / Save as PDF; there is no upload or new live data.
- **Ideas:** the board remains the only place to capture and organize ideas. Copying an idea to a Personal draft preserves the existing account, schedule, attachments and source idea. Approval is required to replace a caption, and Queue changes only after the normal explicit save. Ideas now round-trip in Personal JSON backup; restore names replacements and protects newer tab data.

## Dec 16: Ordered media and version-bound client feedback

- **Local media:** select 2–10 original saved photos in Library, choose their order, preview each destination in Compose, and see the saved carousel in Queue and Calendar. Missing originals, unsaved draft conflicts, and failed attachment persistence are surfaced rather than hidden.
- **Team review:** new feedback-only links on the updated backend bind to the actual post the client was invited to review. When that content changes, ask for a new link; earlier feedback remains historical. Queue status is not changed by client feedback, and the client does not need an app login. Existing unversioned links retain legacy behavior.
- The Pages app does not deploy the SQLite backend or send to publishing providers. Hosted client review and real provider publishing remain separate checks.

## Dec 16: Three first-use fixes

- **New post:** leaving a queued edit requires a choice; starting a draft never inherits the old post’s account or schedule.
- **Team:** local assignment is the first action for an ordinary signed-out visit. Incoming invitations and signed-in permissions retain their own entry flow.
- **Manual inbox:** add and select the exact receiving account without losing the typed message or needing a provider.

These fixes do not add hosted publishing, live provider metrics, or WhatsApp delivery. The app design system and approved identity are unchanged.

## Dec 14: Owner-journey audit and first implementation chunk

This batch targets the existing workspace, not the approved logo or marketing website. Nothing has been deployed. Use the [QA ledger](QA.md) for measured results and the [feedback log](FEEDBACK.md) for decisions.

- **Fixed:** shared dropdown spacing and forced-colors fallback; populated mobile Team invitation actions; corrected WhatsApp copy to distinguish the owner companion from a real team inbox; Accounts and Compose now show a native picker for all 19 supported platforms.
- **Verified locally:** exact cross-channel preview; same record after Queue and Calendar reload; manual analytics/CSV; two-session team invitations and independent assignment; WhatsApp draft handoff without sending.
- **Open product blockers:** multi-asset upload, required media for Ready, first-run account onboarding, live analytics on screen, closed-registration invite journey, shared WhatsApp assignment and reply, hosted provider credentials/delivery, and legacy fixture review.
- **Requirements added, not shipped:** GoHighLevel-class campaign/ads, funnel and website builders with custom-code mode, AI DMs and voice agents, and account-triggered competitor discovery. [Growth OpenSpec proposal](../../openspec/changes/plan-growth-workspace/proposal.md).
- **Next implementation:** finish media upload → per-destination preview → Ready gate, followed by separating first-run example accounts from own accounts. Test recreate/edit, cross-channel and server paths before touching delivery. Next separately build the shared WhatsApp journey from the authorized inbox to a reply receipt, not another dashboard link.

Update this file after each batch. Mark each module fixed, partial, blocked or not started, list tests actually run, and do not mark an entire release ready from local-only evidence.

## Dec 14: Human-touch design direction

- **Documented:** owner feedback, Pinterest interaction references, natural English UI examples and acceptance checks in [Human touch](HUMAN-TOUCH.md).
- **Planned, not implemented:** final copy and visual craft review after each core flow is usable; audio and voice work deferred by the owner. No change to production voice calls, generated audio, logo or website.


## Dec 14: Requirements-first implementation batch

See the [module build plan](BUILD-PLAN.md) for the sequence and product acceptance criteria. Draft work only; no hosted release or real provider calls.

- **Publishing:** Compose, Queue and server validation now require video before a Reel or Short can become Ready. The scheduler also refuses invalid examples. Incomplete drafts remain editable. Chromium exercised missing/image-only media, reopen, bulk and individual Ready actions, and a direct video link at 390 and 1440px. A URL-format check is not a delivery test.
- **Overview:** Bento prioritizes the actual queue and shortcuts; notes and totals stay below. Chromium exercised populated and empty workspaces at five widths in both themes and checked the real destinations. No marketing-site or logo changes.
- **First-run and invites:** Accounts labels untouched starter examples; newly added accounts are distinct. Browser account lifecycle and invitation journeys were exercised. Closed registration now offers recovery instructions without bypassing account setup.
- **Analytics:** Provider refresh is guarded by the verified source owner. Manual records remain intact. The unscoped legacy route no longer receives the browser's refresh; distinct-user backend checks cover the new boundary. No live provider verification.
- **Security and deferred work:** Reviewed the 28 redacted scanner matches from the prior branch; no production credential was identified among them. [Ordered Carousel media](../../openspec/changes/carousel-media-assets/proposal.md) is an implementation contract, not an upload feature yet. Shared WhatsApp, hosted publishing, full sample isolation, and growth modules remain open. Voice and audio are on hold.

### WhatsApp Inbox in the platform

The existing WhatsApp screen now opens with an in-app conversation list and thread. The backend binds one configured companion installation to one workspace and checks active member roles before serving customer data. The marketing site and approved logo are unchanged.

### Dec 14: Platform-native previews, modal/form fixes, and full workspace module build

- **Publishing & Composer:** Authentic native post previews for all 19 platforms and post types (Feed, Carousel, 9:16 Reels/Shorts/Stories, YouTube, X, Threads, WhatsApp, Telegram, Discord, Pinterest, Reddit, GBP, Bluesky, Mastodon, Tumblr). Added drag-and-drop media dropzone, ordered multi-slide Carousel (up to 10 slides with reorder and slide-by-slide preview), reusable local Media Library, Queue media thumbnails, Calendar media tags, and 1-step Quick Add Account + Clear Starter Samples bar.
- **UI & Form Fixes:** Fixed centered `<dialog>` placement (`margin: auto` + backdrop blur), `<select>` double-arrow (`::picker-icon`) and 2-line wrap, Brand outreach / Manual inbox / Analytics Record metrics top-aligned responsive grids, and `Go to manual inbox` action-bar placement.
- **Shared WhatsApp Inbox & Unified Contacts CRM:** Extended `backend/src/whatsapp-inbox.js` with role-checked (`owner`/`admin`/`editor`) `/assign`, `/takeover`, and `/reply` routes (covered by unit tests in `backend/test/whatsapp-inbox.test.js`), upgraded `whatsapp-inbox.js` with team assignment, human takeover/resume, template/text reply composer, and honest local workspace sandbox mode. Added `#contacts` (`contacts-crm.js`) with unified timeline, opt-out (DNC) controls, and 1-click sync from Outreach, Manual Inbox, WhatsApp, and Sites/Funnels leads.
- **Competitor Intelligence (`#competitors`):** Added `competitors.js` with niche/account-matched reviewable suggestions, custom competitor tracking, honest side-by-side comparison (missing metrics stay `—`, never zero), and 1-click `Create post draft` handoff to Compose.
- **Sites & Funnels Builder (`#sites`):** Added `sites-funnels.js` with multi-page Websites and multi-step Funnels, visual block editor, isolated Custom HTML/CSS/JS mode (`sandbox="allow-scripts"` without `allow-same-origin`), Desktop/Tablet/Mobile live preview, working test-lead capture into Contacts CRM, immutable version publishing + rollback, and standalone HTML download.
- **Campaigns, Ads & AI DM Assistant (`#campaigns`):** Added `campaigns-ai.js` with campaign drafts linked to Sites/Funnels, live Sponsored Ad preview, mandatory owner spend-cap approval gate (zero live spend locally), truthful performance tracking, and draft-first AI DM Assistant with FAQ knowledge base, opt-out block, and human escalation sandbox. Voice & audio remain paused by owner request.
- **Scope boundary:** New growth modules and the local inbox sandbox persist locally; personal JSON backup/import (`exportData()` / `importData()`) covers 8 module keys (`sm-contacts`, `sm-competitors`, `sm-competitors-meta`, `sm-sites`, `sm-campaigns`, `sm-ai-dm`, `sm-media-library`, `sm-wa-local-threads`) and excludes Team posts, sign-in settings, BYO LLM keys (`sm-ai-dm-keys`), and device-local OPFS/IndexedDB media binaries (newer Wave-1 UI preference keys `sm-wa-saved-replies`, `sm-wa-thread-meta`, `sm-wa-service-meter`, and `sm-shell-notif-read` are not yet in `exportData()`). Live OAuth publishing, hosted WhatsApp delivery, custom domain DNS hosting, and paid ad-account launching still require authorized staging/production credentials.

## Dec 14–15: Shell chrome, final logo, deep research & Wave-1/Wave-2/Wave-3 updates

- **Shipped & verified on disk:**
  - **Final Approved Logo & Favicon Sync (approved by owner):** Unified the rounded L+dot lockups (`brand/{omnisocial,omnisocial-dark,icon,icon-light,icon-dark}.svg`; `#b99aff`/`#f5f3f8` dark, `#743FE4`/`#19171f` light) and matching theme-aware favicons, manifests, and OG assets across `index.html`, `website/*.html`, and `{help,privacy,terms,404}.html`, leaving marketing website copy and layout untouched unless the owner approves changes (`sw.js` unified at `r48`, bumped to `omnisocial-v41-r49` after Wave-2 polish).
  - **Deep Research (`research-arindam200`):** Completed [DEEP RESEARCH (2026-12-14)](DEEP-RESEARCH-2026-12-14.md) with 83 canonical primary-source URLs covering competitive pricing/gates, disk parity, and a `$0/mo` production architecture.
  - **Tier-1 Zero-Audit `$0` Direct Publishers (`backend/src/direct-publishers.js`):** Implemented pure-Node direct adapters for Bluesky (ATProto), Mastodon, Telegram Bot API, and Discord Webhooks plus explicit Manual/BYO-Key boundaries for Facebook Groups (Meta Graph v19+ retired) and X (pay-per-use credits); `backend/test/direct-publishers.test.js` passed `15/15` (awaiting `scheduler.js` wiring).
  - **WhatsApp Companion Write Bridge & Graph Upgrade (`whatsapp-tool/`):** Bumped default `WHATSAPP_GRAPH_VERSION` from expiring `v21.0` to `v26.0` (`env.ts:108`) and shipped authenticated `POST /internal/omni-inbox/conversations/:id/reply` (text/template, stub dry-run + cloud-api, preserving `botMuted`) and `POST .../takeover` (`omni-inbox.routes.ts` + `inbox.service.ts`); verified `15/15` test files (`205/205` Vitest tests PASS) and `npm run typecheck` (`0` errors).
  - **Module-level checks passed:** `competitors.js` (`node --check`, sandboxed assertions), `campaigns-ai.js` (`node --check`, VM behavioral suite), `modules.css` (`29/29` new module primitives, `42/42` dark/light WCAG pairs `>= 4.5:1`), plus Wave-3 `/humanizer` copy passes on `contacts-crm.js`, `whatsapp-inbox.js`, and `composer-media.js` (`node --check` PASS, `backend/test/platform-modules.test.js` `6/6` PASS, `backend/test/whatsapp-inbox.test.js` + `platform-modules.test.js` `10/10` PASS; live Python Playwright `scripts/qa_whatsapp_in_app_inbox.py` still pending because the default Python environment lacks `playwright`).
- **Implemented on disk (final Wave-2/Wave-3 runtime + browser Product QA pending):**
  - **Shell Chrome (`shell-chrome.js`, `shell-chrome.css`, approved by owner):** Top-right live Notifications (`#header-notif-*`) and User Profile/Workspace (`#header-profile-*`) popovers plus compact `.sidefoot` (`#sync-line` single-line badge, segmented `Shortcuts` + theme toggle, `·`-separated utility links, independent `#nav` scroll), including Wave-2 WCAG `>= 4.5:1` read/tag contrast, WAI-ARIA list/region roles, `focusout` dismissal, centered `#cmd-open`, and `44px` mobile touch targets.
  - **Composer Media, IG 3×3 Grid & CSP (`composer-media.js`, `index.html:7`):** IndexedDB/OPFS local binary persistence up to 100 MB (lifting the 1.5 MB `localStorage` cap; binaries stay device-local and excluded from JSON backups while compact thumbnails stay in `sm-media-library`), collapsible Instagram 3×3 Visual Feed Grid Preview across Composer, Queue, and Calendar, `index.html:7` CSP `blob:`/`https:` allowances for full-res local playback, and Quick Add cleanup (`#qa-clear-samples` hides when 0 starter samples remain; `#quick-account-form` uses `.ghost`).
  - **Contacts CRM (`contacts-crm.js`):** 5-column Kanban pipeline, `$` deal values, UTM/campaign attribution, and RFC-4180 CSV import/export alongside the unified timeline and DNC opt-out.
  - **Competitors (`competitors.js`):** 4 ToS-compliant public API connector cards (YouTube Data API v3/RSS, IG Business Discovery, Meta Ad Library, Bluesky/Mastodon feeds), optional on-demand Bluesky public lookup, editable content pillars/hook notes, and RFC-4180 CSV export (`—` preserved for missing metrics, never `0`).
  - **Sites & Funnels (`sites-funnels.js`, `site-preview.css`):** 1-click Link-in-Bio generator (`sm-bio`), working exported HTML `<form>` actions (`formAction`), and Funnel Step A/B variants.
  - **Campaigns & AI DM (`campaigns-ai.js`):** Draft-first Visual Comment-to-DM Flow Builder (Trigger -> locked Opt-Out/Escalation safety gate -> Action chain), multi-turn simulator, and BYO `$0` LLM drafting config (Deterministic local default, Ollama Local, Groq Free, Cloudflare Workers AI; Gemini Free PII warning; `sm-ai-dm-keys` excluded from personal JSON backups).
  - **Shared WhatsApp Inbox (`whatsapp-inbox.js`, `backend/src/whatsapp-inbox.js`, `backend/test/platform-modules.test.js:466`):** 24h CSW countdown timer, Oct 2026 1,000-msg monthly free service-message meter (`sm-wa-service-meter`), billable template guard, unified triage bar (`All`/`Unread`/`Mine`/`Unassigned`/`Resolved`) + search, editable Saved Replies (`sm-wa-saved-replies`), internal team whisper notes (`sm-wa-thread-meta`), backend `/takeover` forwarding `botMuted` with `companionSynced`, and updated `/takeover` assertion in `platform-modules.test.js:466`.
  - **Database Portability Groundwork (`backend/src/db.js`):** Pure-JS `normalizeHandle` / `normalizeSearchText` / `buildSearchNorm` plus opt-in `SHADOW_NORM_SPEC` blueprint for future Cloudflare D1 / Turso LibSQL / Neon Postgres migration without breaking local SQLite `SELECT *` contracts.
  - **Craft Polish & Audits (`heydamir/unslop`):** Polish-mode 9-pass CSS tightening across `modules.css`, `app.css`, `preview.css`, `shell-chrome.css`, and `site-preview.css`, plus 10 read-only UI/CSP/microcopy/accessibility audits.
- **Dec 15 Wave-3 active track & remaining gates (do not claim verified until run):**
  - **Wave-3 owner upgrades in progress:** "You vs. Competitors — Improvement Playbook" Plus Feature + `/humanizer` copy pass in `competitors.js` (3-column comparison of your real `sm-posts`/`sm-accounts`/`sm-stats` signals vs. tracked competitors with concrete next moves and 1-click *Draft counter-post* handoff), remaining `/humanizer` pass on `sites-funnels.js` and `campaigns-ai.js`, pre-push security/Git hygiene cleanup (`.gitignore` hardening, untracking `graphify-out/`, synthetic Telegram token fixture in `direct-publishers.test.js`, removing private deploy URL/client name leaks in `whatsapp-tool/deploy/`, and BYO key DOM hardening in `campaigns-ai.js`), and the Dec 15 global Agent Skills wave targeting `~/.agents/skills/` (external git clones hit command-approval timeouts in worker sessions and remain pending user-approved install outside `repo/`).
  - **Final Two-Layer QA verification pass (pending):** Run **Product QA** (walking real owner flows and buttons end to end in Chromium across desktop/mobile and both themes) AND **Technical QA** (full Node backend test suite, `whatsapp-tool` Vitest, Playwright/Chromium contract suites, and pre-push secrets/Git hygiene gate) before claiming Wave-2/Wave-3 verified.
  - **Post-push & hosted staging gates:** Dynamic 19-platform caption variant JS wiring (`#p-variants-extra` container is in `index.html:182`), wiring `direct-publishers.js` into `scheduler.js`, real loopback integration test booting both `backend/` and `whatsapp-tool/` without mocked `fetchImpl`, hosted DB tables/sync for growth modules, live OAuth/Meta staging verification (`Ready` still does not mean `Published`), and **Voice & audio remain ON HOLD per the Dec 14 decision** (pending the owner's `/grill-me` confirmation on unpausing a local `$0` Voice Lab).

## Dec 15 — revamp intake

[First-run navigation inventory](ACTIONS.md) and [QA boundaries](QA.md). The new owner specification requires connect-first onboarding despite existing no-login metadata. Preserve local data during any migration. Next inventory global Settings, dialogs and populated role-specific controls before locking storage, API and MCP behavior. No runtime changes or deployment in this pass.

## Dec 15 — connect-first entry and Overview

Added a shared setup screen for fresh data routes, Settings access, an explicit local planner, and a queue-first Overview. Prior local records remain accessible. Team and invitation recovery stay reachable. Local planning is a compatibility exception to the strict lock request. Provider sessions require a connected row. No API or database change. Live session, individual platform gating and hosted verification are pending.
Optional per-tab preferences are available in Connections. Role and topic inform the caption placeholder. Preferred channels sort first within their status group. No account is connected by this preference.

## Dec 15 — navigation rebuild

Replaced the Library alias with dedicated Settings. Consolidated navigation and mobile utilities, gave Calendar its own mobile shortcut, and retained WhatsApp in Conversations. Restored the selected bottom tab after reload. Kept the Calendar interior unchanged. Changed the test harness to wait for MCP subprocess shutdown before deleting test databases on Windows and accept CRLF in ignore-file checks.
Dec 15. Composer now starts with the native 19-platform picker and account selector. Connected and preferred channels are prioritized. Date and time slot instructions point to Settings. Calendar interior remains unchanged.
Dec 15. Server sessions filter unconfirmed starter accounts. Connections uses a platform picker. Server-only handles appear in Accounts without local delete controls. Compose checks Ready on primary and cross-post destinations. Team and Overview are reachable on confirmation.
Dec 15. Queue promotion now recognizes server-only connections and checks workspace scope. Team approval and Composer share the browser-side connection check. No API or database changes.
Dec 15. Moved shared access above local assignments on phones. Removed the duplicate copy action and hid the management-only activity log for Editors and Viewers. Fixed the return to Team after invitation sign-in, including a Settings reload.
Dec 15. Fixed missing review destinations in Composer and Queue. Removed unconfirmed starter handles from signed-in platform choices, preview fallback and cross-post recipients. Team tests now exercise the shared post lifecycle.
Dec 15. Client review displays expiry in the browser time zone and wraps mobile actions. A third isolated guest browser verified the feedback-only handoff, the manager response view and two unavailable-link paths.

### Dec 15 — PR #5 continuation
Completed four scoped fixes on the draft: narrow-header and keyboard Analytics navigation, Contacts filter ownership, local WhatsApp draft isolation, and anonymous client-review recovery after temporary service errors. Separate Chromium journey coverage and the unchanged Calendar boundary are listed in QA. Full product acceptance and hosted integration remain open; no merge or release.

### Dec 15 — continued local workspace journeys
Verified Library attachment replacement and restoration, Manual Inbox closed-state behavior, and the AI DM assistant's browser-secret and loopback boundary. The browser no longer offers provider password fields; Groq and Cloudflare are labelled as needing future server setup. Runtime evidence is in QA. These are local workflow checks, not live social messaging, cloud AI certification, or launch clearance.

### Dec 15 — restore, competitor evidence, WhatsApp and website
The local restore no longer overwrites another tab's newer Contacts write during confirmation. Competitors protects existing work and treats demo suggestions as examples, not evidence. Hosted-style WhatsApp controls now require a positive companion acknowledgement and do not depend on a publishing account. The draft public Platforms route uses the existing site template and an optimized real Accounts screenshot with synthetic entries. No live provider delivery, deployment, or comprehensive release clearance.

### Dec 15 — Compare and analytics provenance
The public Compare route uses official product/help links for Buffer, Postly, Metricool, and HighLevel, with scope-specific OmniSocial caveats. Overview exposes the account and record source so two rows for the same social platform remain distinguishable. See QA for the 11-route browser/sitemap check and the account/CSV reconciliation.

### Dec 15 — launch guides and delivery truth
The scheduler refuses an unverifiable channel instead of guessing. WhatsApp receipt handling now separates test runs, accepted responses, unconfirmed results, and delivery states; the synthetic stub reply remains marked not sent on reload. The MCP generator no longer guesses local account 1. The English website adds actual MCP setup and dated release notes in the existing look. No real social or Meta delivery was exercised, and the browser site does not deploy the Node scheduler or WhatsApp companion.

## First-run and Inbox release slice

Implementation: empty fresh Accounts, direct manual Inbox route, and a guard against partial automatic Carousel delivery. Hosted Carousel uploads and native unified Inbox are still open.

Dec 15: Settings backup and restore now disclose that IndexedDB/OPFS originals are excluded; saved previews and links may transfer. Clean-browser restore and cancellation verified at 390/1440. Portable original bytes and hosted multi-device assets remain open.

Dec 15: Library Download original must return exact original bytes. After metadata-only restore, the same action reports an unavailable original instead of downloading a preview with the original name.

### Dec 15: Calendar feed preview and exact account scope

One feed grid remains in Calendar. Compose and Queue link to it; cross-brand tile mixing is removed. See the [browser QA](QA-CALENDAR-FEED-GRID.md) and [parity register](FINAL-FOUR-TOOL-PARITY.md). Provider feeds and direct grid reordering remain open.

### Dec 15: Next queue time respects the Composer workspace

The suggestion no longer skips a valid time because the same handle is scheduled in another workspace or because the operator is editing the same post. Chromium 390/1440 verified the same handle across Personal and Team and unchanged Draft status with real loopback post data. The fixture provides only the connection gate; provider publishing was not exercised.

### Dec 16: Personal posts CSV review

The Library import now shows line-by-line draft previews and excluded-row reasons. It preserves physical line numbers after blank or quoted multiline text, and refuses a pending import when another tab changes stored posts. Accepted rows still become only Personal drafts. QA script: `scripts/qa_post_csv_preview.py`; existing post and brands CSV evidence: `scripts/qa_post_outreach_csv.py`.

The same caption and destination at one exact instant are recognized as duplicates even when imported in different time zones. Different accounts and genuinely different instants remain importable; ambiguous schedules retain their wall-clock fields for review.

### Dec 16: Personal account queue times

Settings now lets a saved Personal account use its own daily slot times or return to the browser default. Composer shows which schedule it uses, with the draft time zone, and still only suggests a time. The validated preferences are included in Personal backup export/restore. Team Composer uses the browser default, not a teammate's Personal override.

### Dec 16: Personal posting days

Personal queue suggestions now skip excluded weekdays in the draft time zone. All-days schedules remain unchanged. Tests cover a UTC date boundary, an occupied time, another account, and backup/reset/restore. This does not publish or change a scheduled post.

## Redesign continuation: counting releases without inflating parity

This is a count of the bounded browser release slices on the continuation branch of work, not a count of every historic edit or every platform requirement. A fix, cleanup, and hosted cherry-pick are not three slices.

| Slice | Evidence |
|---|---|
| Multi-page marketing redesign | [#12](https://github.com/AsadDev42/OmniSocial/pull/12) |
| Homepage text motion | [#13](https://github.com/AsadDev42/OmniSocial/pull/13) |
| Browser-only planner and site export fixes | [#14](https://github.com/AsadDev42/OmniSocial/pull/14) |
| Competitor comparison account scope | [#15](https://github.com/AsadDev42/OmniSocial/pull/15) |
| One Calendar feed preview | [#16](https://github.com/AsadDev42/OmniSocial/pull/16) |
| Exact workspace queue slot suggestions | [#17](https://github.com/AsadDev42/OmniSocial/pull/17), regression annotation follow-up [#18](https://github.com/AsadDev42/OmniSocial/pull/18) |
| Personal CSV preview and row diagnostics | [#19](https://github.com/AsadDev42/OmniSocial/pull/19) |
| Equivalent timestamps recognized as duplicates | [#20](https://github.com/AsadDev42/OmniSocial/pull/20) |
| Personal account daily queue times | [#23](https://github.com/AsadDev42/OmniSocial/pull/23) |
| Restrict Personal suggestions to selected days | This release's weekday browser check, `scripts/qa_personal_posting_days.py` |

The [four-tool register](FINAL-FOUR-TOOL-PARITY.md) has **21 broader capability tracks**; its complete acceptance is still open on each. Completed slices contribute to some of those tracks but do not close a track or a full product QA gate. In particular, provider publish/reply, fully deployed Team workflows, and provider-backed analytics or monitoring still need live evidence. Parallel [PR #22](https://github.com/AsadDev42/OmniSocial/pull/22) is not counted as a live slice, and [draft #11](https://github.com/AsadDev42/OmniSocial/pull/11) is not a deployment.

### Dec 16: parallel continuation batch

| Slice | Outcome |
|---|---|
| Distinct Personal weekday times | The selected weekday can use its own times or the account's usual times; Team remains independent. |
| Public competitor observation evidence | Explicit link and observed date stay attached to the manual record and its exported evidence. Citing a URL does not verify delivery or engagement. |
| Forms review before a site/funnel download | See which forms are disabled, which use web destinations or email drafts, and which custom-code pages were not inspected. Jump to the exact destination field. |

These are three browser slices, not the closure of a parity track. No real publish, hosted backend deployment, or external form delivery is certified.

### Dec 16: Requirements-first continuation
The [A–Z revamp plan](REVAMP-ROADMAP.md) records release dependencies, protected decisions, and acceptance. The approved identity baseline is captured with a reproducible gate. The 13 public slices and 21 open capability tracks remain separate totals; planning and logo QA do not count as new finished parity features.

WhatsApp browser policy correction: the older monthly “1,000 free” meter and “try anyway” path are superseded. A displayed reply window requires a verifiable latest customer message. Closed/unknown windows and unverified templates remain draft or local preview only. The browser gate does not certify the companion, a live transport receipt or pricing.

The first two implementation slices from the new map are the bounded Personal Instagram draft-time swap in the Calendar feed inspector, and the WhatsApp browser window/template guard. Neither changes Calendar layout, logo, campaign sending or the public marketing layout. The independent Inbox entry, shared provider flows, tab redesign and new website remain separate upcoming work.

## Dec 16: Manual inbox has its own destination

Previously `#inbox` opened Outreach and due follow-ups hid new manual messages. Now Inbox and Outreach have separate destinations and counts in the sidebar and mobile More. Ctrl+K, existing shortcuts and saved links open the same manual log. No changes to the approved brand, Calendar layout, storage or server contracts.

[Local verification](QA.md#manual-inbox-navigation) covers navigation, manual message actions and adjacent flows. It does not demonstrate provider delivery or complete the unified inbox requirement.

### Manual inbox: results, reader and capture

Changed the task order from form-first to list-first. One selected message exposes its actions in context. The recording screen accepts multiline text; Back preserves unfinished capture while the tab stays loaded. No provider session or messaging behavior added. [Local browser evidence and limits](QA-INBOX-READER.md).

### First-run setup keeps the requested screen

The entry screen now puts workspace sign-in and the browser-only planner side by side. A visitor who starts from Queue, Inbox, or Compose and reloads during sign-in still reaches Connections with that destination intact. Only a successful current-workspace check with a confirmed applicable channel offers the return action; pending, expired and failed checks do not. A pending invitation takes priority and WhatsApp keeps its distinct access path.

[Workspace entry QA](QA-WORKSPACE-ENTRY.md) uses a real local Express/SQLite sign-up and synthetic connection records to check navigation. This is not a production hosting, OAuth, live messaging, publishing or full onboarding certification. The broader capability tracker remains separate from these scoped releases.

### Team originals and server safety consolidation

The new main-based candidate brings in the verified workspace-only Carousel originals, backup/restore, sign-in recovery, sync ownership safeguards and WhatsApp teammate assignment from historical draft #11. Already-released Analytics, site, Calendar, and newer first-run and Team invite flows are not redone. [Evidence and release boundaries](QA-HOSTED-CONSOLIDATION.md). GitHub Pages runs the browser app only; no hosted backend or provider connection is enabled.

### Verified continuation: latest main only

- [#35](https://github.com/AsadDev42/OmniSocial/pull/35) consolidated the verified unique hosted work on latest main. The historical draft stays read-only and did not roll main back.
- [#36](https://github.com/AsadDev42/OmniSocial/pull/36) reads one stable saved Personal backup snapshot. It does not promise original file bytes in JSON.
- [#37](https://github.com/AsadDev42/OmniSocial/pull/37) redesigned the 10 public marketing routes and verified the live screenshot tour and draft handoff.
- [#38](https://github.com/AsadDev42/OmniSocial/pull/38) fixes Overview overflow and exact brand search, and blocks stale browser-only Composer saves without erasing typed edits.
- [#39](https://github.com/AsadDev42/OmniSocial/pull/39) fixes tablet Queue reflow, denied WhatsApp draft saves, and denied clipboard recovery for a verified current invitation.

Scoped app release slices and the [21 open capability tracks](FINAL-FOUR-TOOL-PARITY.md) are different counts. A Pages release does not deploy a hosted backend or prove live provider delivery. New work starts from the latest main; no continuation schedule is needed to perform an immediate release check.

### WhatsApp phone search

Extended phone search on top of #108 without changing stored messages, workspace selection or provider requests.

### Local WhatsApp number lookup after #109

The Add test conversation prompt stores a number in the display name. Search now handles that format on existing and new rows. Saving opens the conversation in All and clears the previous query. A failed write keeps the list and filters intact. The shared API still omits private WhatsApp identifiers. Next, verify shared lookup with authorized test data using only permitted fields.

### Consolidation after #109
The [main release review](MAIN-VERIFICATION.md) reconciles the three older overlapping PRs and the 21 capability tracks. The same workspace search now finds workflows by task and videos by title. Analytics handles immediate reopening of a cancelled picker. Contacts checks for concurrent changes while reading a file. Project downloads have scroll clearance under the header. No Calendar layout, logo, schema or provider changes.

### r337 — Assistant and support entry points

Added private AI Assistant chat over optional server-side Ollama, exact shortcuts to common workflows, and same-scope Compose handoff. Moved the existing Support desk from the profile menu to Workspace, made all Campaigns tools visible on narrow screens, and removed the default signed-out storage badge while keeping sign-in and sync instructions where needed. See [scope and acceptance evidence](QA-ASSISTANT-SUPPORT.md).

### r338 — Review a Team draft from AI Assistant

Assistant can now save a selected reply as a Team draft using the same posts API and role rules as Queue, without copying it to another form. Review shows the exact caption and Team and requires a platform. Save has safe retries and never schedules or sends. Personal still uses Compose. The full [ten-competitor workspace flow audit](COMPETITOR-WORKSPACE-FLOW-AUDIT.md) also informed the clearer Team scope in Compose; the remaining scheduling, account, reports and messaging action gates are listed separately.

## Workspace controls and responsive layout

[Local accessibility and layout checks](QA-WORKSPACE-UI.md)

## Dec 19 — Owner feedback review

[Review by original feedback line, local checks and remaining release work](FEEDBACK-RECHECK.md).

See [CHANGES.md](../../CHANGES.md) for public bio publishing, social listening, mobile setup, caption checks, report branding and session replies. [Local results and outstanding acceptance](FEEDBACK-RECHECK.md#matrix-follow-up-after-the-new-tools).
