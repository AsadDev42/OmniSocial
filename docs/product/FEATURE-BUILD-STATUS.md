# What works in the demo, and what still needs building

Snapshot: [main at #67](https://github.com/AsadDev42/OmniSocial/tree/472edb1be9d1baf9b20035a77d9adc740ab80a10), 16 Dec 2026. Use [current releases](CURRENT-RELEASES.md) for subsequent changes and [the full matrix](FINAL-FOUR-TOOL-PARITY.md) for the original acceptance tests.

- **Shipped through #67:** 70 scoped app fixes (63 through #62, then 7) and four larger app increments. Website changes count separately. These are release counts, not a percentage of the product.
- **21 capability tracks:** 20 marked partial; one marked existing locally (feed preview). No entire track is absent, and none meets its full cross-product acceptance criteria. Missing features inside those tracks are listed below. The number of undiscovered issues is unknown.
- **Read the columns independently.** Browser means the named local task works in a browser; API means the named operation has local backend evidence. Code means a path exists, not that the full task passed. A demo can be complete for a narrow job even when production has never been connected. Defer unavailable external checks, not implementation. An observed software failure still needs a fix.

## Current release boundary

Verified operator snapshots and revision-bound Team invitation cancellation/replacement are additional scoped increments. Actual production access, transport and hosted rehearsal remain separate.

[Main through #75](https://github.com/AsadDev42/OmniSocial/tree/ff6b69dbe26138b5047802cfcd69b9a8716fee35) has the later slices listed at the end of this register. In particular, **channel pause, multi-slot Personal reorder, Markdown and PowerPoint export, prior-period Analytics, local draft priority, idea editing, and shared WhatsApp notes** are no longer build-next for those exact modes. The table below is the retained #67 baseline, not a second count of remaining features.

- Public Pages build #75 is verified. It serves the app shell and independent marketing website, not the Node worker, hosted SQLite or standalone companion deployment.
- No broader capability is certified end to end by the scope fixes. Give local behavior, real API on fixtures, and authorized production evidence separate verdicts.
- Separate YouTube title and description are persisted for Personal video and Shorts through the strengthened sync contract. Publishing is manual for explicitly titled posts; Team title support, live provider payload mapping and receipts remain separate.
- Keep earlier PRs #11 and #22 out of the release graph: #35 and #29 shipped those flows on later code. Companion branding from #4 was transferred onto current source in #75; older layouts must not replace the latest website.

## Demo evidence and next increments

The [eight groups](NEXT-WORK.md) cover the same tracks, not additional work counts. Only the corresponding live claim depends on the last column. For new work, record the tested job, demo outcome, remaining scope and commit in [Progress](PROGRESS.md); keep the snapshot date and release boundary explicit.

| Track | Available at #67 | Missing or incomplete: build next | Separate production evidence |
|---|---|---|---|
| PUB-01 · Partial | Browser: [account and weekday slots](../../scripts/qa_personal_posting_days.py), next-time suggestions, scoped Queue. | Pause one channel in UI and scheduler; add priority, refill, shuffle and shared slots without silently moving existing posts. | Authorized channel receives an eligible post once after resume, never while paused. |
| PUB-02 · Partial | Browser: week/month Calendar, [Personal draft CSV preview](../../scripts/qa_post_csv_preview.py), line errors and repeat drafts. | Editable column mapping, Team and Sheets imports, cross-brand reuse, repeat expiry, variations and category schedules. | Confirm scheduler results per destination across time zones and retries. |
| PUB-03 · Partial | Browser: [caption variants](../../app.js), first comment, platform previews and a YouTube title suggestion. | Persist title separately from description, instance-aware Mastodon limits, media variants, threads, collaborators, tags, polls, documents, captions/subtitles, covers and alt text. | Match each supported payload and receipt, or show a precise manual route. |
| PUB-04 · Partial | Browser: ordered Library photos. API: [Team PNG/JPEG originals](QA-HOSTED-CONSOLIDATION.md) reopen in order; saved Team slides block automatic delivery. | Mixed photo/video assets, durable uploads, accessible reorder through review and retry with no missing slides. | Verify original storage after redeploy and provider order; revoked media must stop delivery. |
| PUB-05 · Existing locally | Browser: account-scoped Instagram grid and [two eligible draft time swap](../../scripts/qa_personal_feed_swap.py) with Undo. | Extend to several eligible drafts with keyboard controls, labels, explicit timing preview and conflict-safe Undo. | Local reorder needs no provider. A live feed claim needs the authorized account's actual order. |
| PUB-06 · Partial | [Account details](QA-ACCOUNT-CONNECTION-DETAILS.md), manual copy and record; API: connection lifecycle with test inputs. | Connect by supported operation, per-account failure recovery, reminders, best-time actions and native sound/effect handoffs. | Verify real OAuth, expiry, refresh and disconnect; distinguish manual records from delivery receipts. |
| MEDIA-01 · Partial | Browser: [Ideas to Compose](../../scripts/qa_idea_composer_handoff.py), backup, templates, hashtags and reusable local media. | Idea board states, capture/share extension, safe RSS and cloud intake with rights and provenance, crop, rotate, watermark and contributor permissions. | Reopen authorized originals on another device and verify revocation. |
| INBOX-01 · Partial | Browser: [Manual Inbox](QA-INBOX-READER.md) drafts, copy and external-send records. [#67](../../scripts/qa_personal_inbox_without_provider.py) allows a signed-in user with matching browser ownership without a publishing connection. | Unify permitted Instagram, Facebook and WhatsApp events, comments, mentions, saved replies, assignment and duplicate-reply protection. | A permitted inbound event and matching reply receipt must survive reload. |
| INBOX-02 · Partial | API: [WhatsApp assignment and takeover](../../backend/test/whatsapp-inbox.test.js) against test input. Browser: reply-window checks and a DM simulator. | Enforce opt-in, template eligibility, welcome, keyword, away, follow-up, story and moderation rules; pause by rule and conversation. Human takeover wins. | Prove actual webhook handling, 24-hour window, escalation and one permitted response on each eligible route. |
| INBOX-03 · Partial | Browser: [Contacts CSV](../../scripts/qa_contacts_csv_commit.py), pipeline, opt-out and manual follow-ups. | Shared timeline, business hours, routing deadlines, restricted notes, masking, close reasons, CSAT and service export. | Prove team visibility and consent boundaries on a hosted workspace. |
| TEAM-01 · Partial | API: [invites](QA-TEAM-INVITATION-HANDOFF.md), roles, assignment, editor review, owner approval and last-owner guard. | Per-channel access, shared notes and mentions, multi-reviewer rules, client calendar access and self-service join recovery. | Join across devices, revoke access and verify each role. A copied link is not email delivery. |
| TEAM-02 · Partial | API: [version-bound client feedback](../../backend/test/client-review-version.test.js), private Team slides and scoped access. | Media/calendar access groups, reviewer timeline, permission-bound exports and client channel authorization. | Test two organizations and channels, expired and revoked links, and no cross-workspace visibility. |
| GOV-01 · Partial | API: [workspace role changes and audit history](../../backend/test/connect-team.test.js). | Add 2FA, identity-provider sign-in, policy controls, review monitoring, advocacy and scoped white-label settings. | Verify identity, revocation and audit retention with an authorized test organization. |
| DATA-01 · Partial | Browser: [account and range reports](QA-ANALYTICS-REPORT.md). API: stored observations, summaries, scoped CSV and synthetic refresh. | Add comparable prior periods, post-level results, audience thresholds, conversions and best times backed by actual observations. | Compare account, period, source, time zone, zero and unavailable values to authorized metrics. |
| DATA-02 · Partial | Browser: [dated observations and comparison](QA-COMPETITOR-ACCOUNT-SCOPE.md), CSV, Playbook and a draft handoff. | Account-triggered discovery, candidate reasons, evidence-based audits and suggestions, listening, sentiment, alerts and forecasts. | Confirm permitted public sources and matching periods. Unknown private reach stays unavailable. |
| DATA-03 · Partial | Browser: [CSV and print or Save as PDF](QA-ANALYTICS-PRINT-REPORT.md); API: authenticated summary and CSV. | One authorized report snapshot for branded PDF, PPTX, XLSX and Markdown, revocable shares and opt-in delivery. | Match authorized source values in each format; verify expiration and authorized delivery separately. |
| DATA-04 · Partial | Browser: [campaign drafts](QA-CAMPAIGN-SAVE.md), local cap records and manual results only. | Import read-only paid and organic data; compare attribution and ROI. Bind server approval to the exact owner, budget, creative and destination. | Read-only validation per ad network. No launch, spend or budget changes during QA. |
| BIO-01 · Partial | Browser: [Bio and Sites](QA-SITE-PROJECT-EXPORT.md), funnel variants, snapshots, HTML and ZIP export. | Hosted publishing and rollback, branded blocks, feed/catalog, domains, short links and consent-aware click/UTM reporting. | Prove domain, deployment, tracking and unpublish. ZIP is not hosting. |
| BIO-02 · Partial | Browser: [lead tests](QA-SITE-LEAD-BOUNDARY.md) count locally; exported forms require a destination. Tests do not create contacts. | Rights records for contributor content, shoppable links, consent-bound leads into CRM, export and mail/analytics adapters. | Confirm one consented test submission at its intended destination and exercise withdrawal. |
| API-01 · Partial | API: Express/SQLite routes and [MCP catalog](../../backend/test/mcp-setup-parity.test.js). A catalog is not action coverage. | Per-action permission, retry and idempotency contracts; provider, design, storage, RSS, CMS, CRM and automation adapters. | Use scoped test identities, compare API and app state, then revoke access. |
| UX-01 · Partial | Browser: [workspace entry](QA-WORKSPACE-ENTRY.md), scoped navigation, recovery and [public website](QA-WEBSITE-APP-SYSTEM.md) checks. | Finish onboarding preferences, capability-specific locks, one action home, bento priorities, keyboard, offline recovery and truthful empty states across roles. | Test actual devices, browser zoom at 200%, assistive tech, both themes and all hosted role journeys. |

## Demo acceptance checks for the next three jobs

1. **Channel pause:** use the real Queue, API and scheduler with two similar test accounts. Persist pause across restart; only that channel stops. Resume deliberately, reject unauthorized changes and prevent duplicate jobs. A visual toggle alone fails.
2. **Feed reorder:** move at least three eligible Personal drafts using the keyboard. Confirm account and times, cancel once, then apply. Reopen Calendar and Queue, compare saved IDs and media, undo and reject stale changes. No provider is required for this planning task.
3. **Authorized report:** sign in to a disposable backend, save distinct records under two identities, request one report and compare exact dates, sources, zero and missing values to the returned file. Exclude the other identity and reject unauthenticated requests. No live metrics or email required.

## Evidence for this snapshot

Local backend check on #67, Node 24.24.0: **37/37 passed**, no skipped tests. The harness used synthetic identities and data; provider and companion responses were fixtures. The first run could not resolve Sharp in the MCP subprocess. With matching lockfile dependencies available to the child process, all eight files passed without changing application code. This is a subset, not 37 additional tests on top of the full suite. Browser descriptions above cite existing release evidence, not a new browser sweep.

From `backend/` with dependencies installed:

```sh
node --test test/analytics.test.js test/assignment.test.js test/carousel-delivery-gate.test.js test/carousel-references.test.js test/client-review-version.test.js test/connect-team.test.js test/mcp-setup-parity.test.js test/whatsapp-inbox.test.js
```

## Other owner requirements

- Keep all 19 planning targets. A saved handle is not OAuth; Ready is not Published. Facebook Group is manual. WhatsApp is messaging for eligible recipients, not a feed. Device originals are not in ordinary Personal JSON backup; use separate originals or links where necessary. [Team slide backup](QA-TEAM-CAROUSEL-BACKUP.md) is separate.
- [Owner journeys](OWNER-FLOW-BLUEPRINT.md): retain the free Personal planner, account-specific connected mode, optional Team step, brand-only Outreach with day 3/7 follow-ups and opt-out, conflict-safe sync, recovery and deletion. Keep the approved logo and Calendar layout. Use Roman Urdu for complete tool workflows and English for the public site; existing English workspace copy still needs review.
- Postly, Postiz, SocialBee, Publer and GoHighLevel requirements remain: blog/newsletter and messaging channels, product feeds, cross-channel campaigns, custom sites and funnels, agency portals, free creative tools and the [five assistant teams](../../AGENTS.md). A plan, connector card or rule draft is not a running agent. Voice and calling stay deferred by owner decision.
- Keep [QA](QA.md) separate from implementation: 15 ordered reviews, 40 sequential reviewers, 100 personas, 100 design checks and 292 SEO items require their own run evidence. Parallel work does not certify those programmes. Use only isolated test identities, no client data, secrets, fees or unapproved outbound actions.

## Builds after the #67 baseline

- **PUB-05:** Personal future Instagram drafts now support a confirmed nonadjacent move with intermediate slots shifted and verified Undo. This closes that browser-planning operation; published posts, Team, and real provider synchronization remain separate scope.

- **DATA-03:** Signed-in Personal Markdown report download is implemented with the real API and local database. Exact scope is verified before export; local unsynced changes are not silently omitted. No provider refresh, hosted delivery, or native PPTX claim.

- **PUB-01:** Owner/admin per-connection publishing pause and protected resume are implemented through the real API, SQLite migration and scheduler, exercised with a synthetic provider, CORS/owner checks and restart. This closes the isolated pause/resume operation on the demo. Full queue refill/recurrence and live production delivery are separate.

- **DATA-01:** Exact Analytics accounts and platform totals can compare same-source current and immediately preceding 7- or 30-day observations on screen. Post-level provider results, attribution and live refresh parity remain separate.

- **API-01:** The real production entry point can serve an isolated rehearsal database without starting background publishing or token renewal. This has local proof; it is not a deployment or a block on explicitly invoked integration routes.

- **MEDIA-01:** Edit a saved Personal idea’s title, channel tag and notes from its card; its existing stage, identity and backup path are preserved. Shared idea collections and media intake are separate.
- **PUB-01:** Personal Queue can prioritize a local draft within its exact account manual order, with safe Undo; visual order does not change publishing time or scheduler sequence. Shared queue refill remains separate.
- **DATA-03:** Add a native, editable, authenticated Personal PowerPoint export from the exact Analytics preview. Hosted report sharing, XLSX and external delivery still require separate work.

- **INBOX-03:** Exact-conversation internal notes persist on the real workspace backend and can be transferred across signed-in teammates. Synthetic thread proof only. Customer send, contact import, SLA, reporting and provider consent workflows are separate.
- **INBOX-01/02:** Allowed-origin browser preflight reaches existing authenticated Assign, Take over and Reply API methods; no authorization change or outbound action was made. Live cross-channel inbox/automation remains separate.

- **API-01:** The SQLite snapshot/restore rehearsal has a verified operator command. This closes the local check only, not real hosting, distributed storage or provider acceptance.

- **TEAM-01:** Owner and Admin can cancel the confirmed pending invitation without deleting a teammate who just accepted, or invalidating a newer link. This is an invitation safety fix, not a hosted workspace or mail rollout.

- **MEDIA-01:** Create a rotated working copy from a supported original and use it in Compose. Crop, larger formats and cross-device hosted originals remain separate.
- **DATA-03:** Exact authenticated Personal XLSX joins editable PPTX, Markdown, and CSV. Versioned hosted share or scheduled report delivery are separate.

- **PUB-03:** Manual Compose/Queue handoff preserves the explicit Personal YouTube title and the original Mastodon caption. Instance-specific automatic scheduling and true transport are not asserted.

- **PUB-02:** Inclusive repeat end date saved to SQLite, browser, Sync, CSV and backups. Shared categories and recurrence variations remain separate.
- **TEAM-02:** Exact, dated review timeline with persisted workspace scope, role-checked access, and guarded export. Older links without proof must be reissued; hosted coverage is separate.
- **PUB-06 / UX-01:** A synced Ready post opens the exact delivery record; public guide links open Account and sync.
