# OmniSocial release verification

This review starts at [main through #109](https://github.com/AsadDev42/OmniSocial/commit/5aa2c15734c8dd4341f6fc60ad91f785806f789f). It compares the [owner feedback](FEEDBACK.md), [requirements](REQUIREMENTS.md), [journeys](OWNER-FLOW-BLUEPRINT.md), [build plan](BUILD-PLAN.md) and [21 capability tracks](FINAL-FOUR-TOOL-PARITY.md) with the checkout. Those records cover prior decisions available in the project. Unpublished local designs and conversations outside this workspace were unavailable.

## One main workspace

Open the [planner](https://asaddev42.github.io/OmniSocial/), choose **Use local planner** and press **Ctrl+K** or **⌘K**. On a phone, tap **Search workspace**. Search opens the existing screen. Each protected action still requires its own permissions. The public site, planner, optional backend and WhatsApp companion remain in the same repository with separate runtime requirements.

| Work | Search terms | Destination |
|---|---|---|
| Start and plan | Overview, New post, Scheduled posts, Feed preview, Import posts CSV | Overview, Compose, Queue, Calendar, Library |
| Conversations | CRM, Follow ups, Manual inbox, WhatsApp inbox | Contacts, Outreach, Inbox, WhatsApp |
| Growth | Reports, Playbook, AI assistant, Bio link | Analytics, Competitors, Campaigns, Sites |
| Workspace | Add account, Connect accounts, Invite teammate, Restore backup | Accounts, Connections, Team, Settings |

Manual Inbox holds manually entered records. Searching for WhatsApp inbox opens the separate companion screen. An existing YouTube draft can be found by its title even when its description is identical to another draft.

## Reconciliation of older work

- The current CSV handoff is based on #20 and #29. The older #22 patch predates the exact draft checks.
- Team carousel work from #11 is covered by the later consolidation in #35. The local browser and SQLite tests exercise saving and reopening originals independently.
- The companion branding from #4 was brought forward in #75. The website has its own design system from #44 and shared app styling from #64. No old branch was merged over those revisions.
- Retain the approved logo, existing Calendar layout and all 19 platform choices. A listed platform is a planning choice. Connection, publishing and reporting eligibility vary by provider.

## Acceptance by capability

The middle column describes the scope present in source, including earlier releases. Run evidence is recorded separately below. No row certifies full parity with Buffer, Later, Hootsuite or Metricool.

| Track | Current scope | Remaining acceptance work |
|---|---|---|
| PUB-01 | Account slots, priority, pause and resume | Shared slot rules, refill and real channel delivery |
| PUB-02 | Personal CSV drafts, deduplication and repeat limits | Column mapping, shared imports and variation schedules |
| PUB-03 | Caption variants, first comment and Personal YouTube titles | Per-network metadata, mixed formats and delivery mapping |
| PUB-04 | Ordered image carousels and Team originals | Mixed assets, durable hosted storage and provider order |
| PUB-05 | Personal feed preview and draft reorder | Verify broader feed behavior against published order |
| PUB-06 | Connection records, per-channel actions and manual handoff | Real authorization, refresh, disconnect and receipts per network |
| MEDIA-01 | Ideas, image copies, Library, RSS and web drafts | Source rights, contributor permissions and cloud intake |
| INBOX-01 | Manual Inbox, public YouTube comments and separate WhatsApp | Permission-aware unified events and duplicate reply prevention |
| INBOX-02 | Assignment, takeover, notes and reply window checks | Live templates, opt-in, moderation, escalation and verified receipts |
| INBOX-03 | Contact imports, local timeline and outreach opt-out | Shared routing, service hours, deadlines and service reporting |
| TEAM-01 | Roles, invitations, assignments and review | Per-channel roles, multi-reviewer policy and cross-device verification |
| TEAM-02 | Versioned client feedback and scoped history | Media permissions and hosted client access review |
| GOV-01 | Role checks and audit records | Multi-factor authentication, identity integration and retention controls |
| DATA-01 | Account subsets, dates, comparisons and recorded results | Provider reconciliation, audience minimums and attribution |
| DATA-02 | Competitor observations, Playbook and public rankings | Automated discovery, listening and evidence-based alerts |
| DATA-03 | CSV, print, Markdown, PowerPoint and Excel paths | Branded delivery, expiring report links and opt-in scheduling |
| DATA-04 | Draft campaigns, budgets and manual results | Read-only network data, verified approval and spend controls |
| BIO-01 | Sites, versions, funnel variants, HTML and ZIP | Hosted publish and rollback, custom domains and consent-aware tracking |
| BIO-02 | Test leads and configured form destinations | Consented CRM intake, withdrawal and contribution rights |
| API-01 | Express, SQLite, MCP and supported adapters | Operation-specific coverage, hosted integration and revocation checks |
| UX-01 | Search, grouped navigation, themes and offline shell | Device and assistive technology review, full role and localization coverage |

Voice, calls and audio generation remain paused by owner decision. No real provider messages, customer outreach, advertising spend or live social posts were authorized for QA.

## Verification evidence for [PR #110](https://github.com/AsadDev42/OmniSocial/pull/110)

- **Product journeys.** 42 selected Python QA scripts passed across the review, including reruns after repair. This is a selection from the repository. Tests used synthetic records and locally built assets. The final r179 release check exercised the website handoff, service worker with 74 cached resources, draft reload, editing, filtered CSV, backup and offline reload at 390 and 1440 px. The design script checked 22 routes at five widths in light and dark themes. Search covered all 17 workspace destinations at 390 and 1440 px.
- **Technical checks.** 566 backend tests passed on local Node 24. SQLite restart, backup and restore preserved original slide bytes and order. The companion build, 205 companion tests and smoke suite passed. The identity check matched 13 assets across 15 pages and two manifests. Strict OpenSpec validation passed for 157 items. [GitHub Actions](https://github.com/AsadDev42/OmniSocial/actions/runs/49834031094) checked the application changes on Node 22.13 and 24.
- **Corrections during review.** Older scripts assumed starter accounts or skipped planner selection, expected outdated labels, or used inactive browser tabs for touch input. Assignment checks now start a disposable SQLite service by default with a synthetic connected channel. Companion navigation uses a mocked socket. Slow parallel runs were repeated without the batch time limit. No external account credentials or real provider receipts were used.
- **Limits.** The current matrix does not establish multi-provider production readiness. Reproduce hosted behavior with authorized test workspaces, channels, provider receipts and retention checks before advertising it. The next product checks are per-account delivery recovery, a consent-bound form handoff and Inbox assignment across real authorized sessions.

### Reproduce the selected scripts

Install the locked backend and companion dependencies, build the companion and set CHROMIUM_PATH to your Chromium executable. Run from the repository root with Python Playwright and the test dependencies installed. The fixture servers bind to loopback.

```sh
set -e
python3 scripts/qa_account_lifecycle.py
python3 scripts/qa_ai_draft_boundary.py
python3 scripts/qa_analytics_account_subset.py
python3 scripts/qa_analytics_custom_dates.py
python3 scripts/qa_approved_identity.py
python3 scripts/qa_assignment_journey.py
python3 scripts/qa_available_account_platforms.py
python3 scripts/qa_backup_restore_conflicts.py
python3 scripts/qa_calendar_feed_grid.py
python3 scripts/qa_campaign_save.py
python3 scripts/qa_channel_publishing.py
python3 scripts/qa_competitor_handoff.py
python3 scripts/qa_contacts_csv_commit.py
python3 scripts/qa_csv_handoff.py
python3 scripts/qa_design_system.py
python3 scripts/qa_homepage_first_proof.py
python3 scripts/qa_hosted_carousel_originals.py
python3 scripts/qa_inbox_navigation.py
python3 scripts/qa_keyboard_accessibility.py
python3 scripts/qa_library_carousel.py
python3 scripts/qa_manual_inbox_filters.py
python3 scripts/qa_marketing_metadata.py
python3 scripts/qa_mobile_navigation.py
python3 scripts/qa_outreach_opt_out.py
python3 scripts/qa_posting_time_review.py
python3 scripts/qa_public_handoff.py
python3 scripts/qa_publishing_handoff_modes.py
python3 scripts/qa_release_candidate.py
python3 scripts/qa_revamp_journey.py
python3 scripts/qa_shared_whatsapp_team_notes.py
python3 scripts/qa_site_lead_boundary.py
python3 scripts/qa_site_project_zip.py
python3 scripts/qa_team_review_decisions.py
python3 scripts/qa_team_workspace_switch.py
python3 scripts/qa_user_journeys.py
python3 scripts/qa_website_platforms.py
python3 scripts/qa_whatsapp_companion_identity.py
python3 scripts/qa_whatsapp_customer_window.py
python3 scripts/qa_whatsapp_in_app_inbox.py
python3 scripts/qa_whatsapp_local_drafts.py
python3 scripts/qa_workspace_options.py
python3 scripts/qa_workspace_roles.py
```
