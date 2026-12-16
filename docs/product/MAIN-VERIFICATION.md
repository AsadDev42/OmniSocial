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
