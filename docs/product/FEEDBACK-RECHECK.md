# Owner feedback review

Baseline [a01a37b](https://github.com/AsadDev42/OmniSocial/blob/a01a37b/docs/product/FEEDBACK.md). Line numbers refer to that snapshot. Each row groups related decisions. A code reference confirms presence only. Historical process requests cannot be proved by rerunning the product. No live accounts, purchases or external messages were used.

| Feedback lines | Recheck and limits |
|---|---|
| 7 | backend/src/db.js, server.js and scheduler.js are tracked. Hosted migration, backups and disaster recovery remain open. |
| 8–10 | Accounts, Compose, Team, Inbox and Analytics have distinct sections. Local permission fixtures passed. Complete provider consent and upload journeys still need real accounts. |
| 11–12, 15, 21, 25, 27–28, 73, 128 | Brand assets stayed unchanged in the UI commits. Overview uses four generated surfaces. Shared theme and touch tokens exist. Full visual signoff, every dropdown, 4px spacing and both themes on every page remain open. |
| 13–14, 23, 29–30 | OpenSpec strict validation and local QA rerun. Historical 48 reviews, independent reviewer identity and all copy are unverified. |
| 16–18, 31 | WhatsApp and Meta fixtures passed. Sites, campaigns and competitor code exists. Live assignment, ads, auto-discovery and external benchmarks need acceptance. |
| 19–20, 24 | Handbook and shell controls present. Keyboard tests passed. Live notification delivery and every empty state remain open. |
| 22, 32, 35 | Voice remains on hold. Historical agent setup and branch choices are not release evidence. Current instruction targets main. |
| 26, 33–34 | Free production cost, Buffer, appointment product and Postiz parity remain unverified. Existing MCP and channel files alone cannot establish parity. |
| 39–42 | Mobile navigation and browser history passed. Calendar stays direct. Full schedule round trip requires separate evidence. |
| 43–47 | Channel and review fixtures cover selected publishing and version boundaries. Server-only account, invitation, caption recovery and real client handoffs require separate end-to-end tests. |
| 49–57 | Reviewed historical PR, credential handling, replacement, rollback, restore, automation and release notes. Historical execution and deployment remain unverified. No server or provider data changed. |
| 61, 65, 69 | Empty local contexts tested. Separate routes passed. Historical parallel work and model selection are not replayed. |
| 77, 81, 85, 89, 93, 96 | Manual Inbox exists, phone lookup normalizes digits in whatsapp-inbox.js. Homepage competitiveness, all past branches and visitor conversion remain unverified. |
| 100, 103, 106 | Default light theme, local planner and mobile navigation tested. Pricing parity, purchase readiness and data retention across every form remain open. |
| 109, 112, 115 | .specify, diagrams and website/three-stage.js exist. No full animation, channel logo or theme acceptance. |
| 119, 123–124, 162 | Comparison matrix reviewed. Ten independent competitor journeys, full reachability and feature parity remain open. |
| 132–134, 138–140 | Separate Comments, Inbox and WhatsApp routes passed at 320, 390 and 1440. Accounts and Analytics opened separately. Provider profile editing, reconnect, homepage practice and delivery need live checks. |
| 144, 148, 152–154, 158 | Mobile current destination and keyboard search passed. Every exact-account deep link, disclosure, library divider, support and Assistant journey still requires coverage. |

## Current requests

The UI rebuild reproduced tracked output. The 11-section Chromium suite with axe passed at 360, 768 and 1440 px. Keyboard tests passed at 320, 390, 720 and 1440. Local loads were 1.22, 1.07 and 1.17 seconds. Largest PNG and WebP were 124 and 72 KiB on disk. Manual screen reader, production speed and full component migration remain open.

75 local Node tests passed across bulkpublish-mock, channel-publishing, client-review-version, team-review-opinions, phase4-live-analytics, phase5-ai-studio, meta-inbox-read, meta-inbox-reply-store, analytics and whatsapp-inbox. All are backend/test/*.test.js suites.

The supplied matrix rates 11 full, seven partial and two absent. That is a supplied assessment. Publishing, Inbox, analytics, writing, approvals, reports and bio pages need further work. Social listening and native mobile were absent from the baseline. PWA files already existed.
The Team review browser script stopped at its hidden status selector. The separate backend tests above do not resolve that browser failure.

## Public comment listening and approval retest

Comments → Social listening filters loaded Instagram and YouTube comments or pasted lines. Tone uses a small English word list. Spike means at least three matches this UTC week window and at least twice the preceding seven days. Sampling and missing dates can bias results. This cannot detect all mentions across a network or send alerts while offline.

scripts/qa_listening.py passed for both simulated result lists, clear, tone, keywords, spike, literal markup and phone width. Chromium also logged sandboxed frame service-worker access errors during the test. No real provider read. The Team browser failure above was a hidden disclosure in the test. After opening Schedule and team first, qa_team_review_decisions.py passed for owner at 390 and admin at 1440, including retry, cancellation and explicit Posted confirmation.

## Mobile and calendar

Mobile setup in mobile/README.md generated both Capacitor projects and synchronized 99 assets. scripts/qa_mobile_install.py verified packaged file equality, a simulated browser install event and the bundled Composer in Chromium. Android SDK and Xcode builds, store signing, native background push and device testing remain outstanding. The provisional ID needs ownership confirmation.

qa_calendar_return_entry.py caught a repeated day in the queue summary after the day-button accessibility fix. Split the two names and verified phone month, phone week and desktop week routes. qa_whatsapp_conversation_ux, qa_manual_inbox, qa_clear_daily_work, qa_competitor_evidence, qa_site_versions, qa_support_records, qa_website_compare and qa_publishing_handoff_modes passed locally.

## Additional reruns

qa_account_directory_layout passed. Pricing passed at 320/390/1440 after following the actual first-visit action and schedule disclosure. Assistant passed all 32 cases after replacing a test-only string evaluation with a CSP-compatible predicate. The public bio and listening tests passed with normal service-worker support enabled and no logged page errors. See [CHANGES.md](../../CHANGES.md) for usage, scope and deployment requirements.

## Matrix follow-up after the new tools

130 tests passed across 15 local backend suites, including the earlier ten plus phase4-channels-major, phase4-channels-niche, phase4-plugs-dm, public-bio and caption-check. These tests exercise adapters with fixtures. No live credentials or customer data were used.

| Matrix item | What can be checked locally | Still open |
|---|---|---|
| Multi-platform posting | Platform variants, delivery-mode UI, BulkPublish and adapter tests | Live authorization, per-network media acceptance and delivery receipts |
| Inbox | Manual records, Facebook reply shortcuts, Meta read fixtures, WhatsApp UI | Verified live read/reply permissions per account and provider |
| Analytics | Provider parser fixtures, filters and browser reports | Reconcile actual post and profile results against native dashboards |
| AI writing | Rule-based caption scoring, Copilot and draft fixtures | Learned voice, automated plan generation and quality testing with an approved model |
| Approvals | Two active non-author approvals for an exact draft, versioned client reviews, browser retry | Real multi-user acceptance and arbitrary sequential approval stages |
| Reports | CSV and branded print/PDF | Scheduled delivery, recipient consent and mail-service validation |
| Bio | Revocable public page, themes and click counters on local server | Hosted deployment and URL check |
| Listening | Loaded Instagram/YouTube and pasted sample analysis | Continuous monitoring, background alerts and additional networks |
| Mobile | Capacitor project generation and PWA install controls | SDK builds, signed distribution, device tests and push infrastructure |

[Implementation and usage notes](../../CHANGES.md) include checks for the current release.
Final rerun after caption checks and reply shortcuts: 100 packaged assets, simulated install and bundled Compose passed. All 11 standard pages passed width and axe checks at 360, 768 and 1440 px. Local load samples were 1.68, 1.50 and 1.28 seconds. These samples include concurrent tests and are not production benchmarks.
