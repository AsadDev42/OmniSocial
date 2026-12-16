# OmniSocial: next work

Baseline: [main after PR #62](https://github.com/AsadDev42/OmniSocial/tree/39f456740324430adec0a7db81a39c0b833b1f34). This is the execution queue, not a parity or launch claim.

[Feature build status](FEATURE-BUILD-STATUS.md) lists what actually works, the next missing implementation in every track, and which results need production evidence.

## What the numbers mean

- **63 scoped app fixes shipped** in the [release ledger](CURRENT-RELEASES.md). This count does not measure every remaining bug.
- **Four larger app increments, counted separately:** ordered Library carousels, version-bound client review, a scoped printable Analytics report, and Ideas handoff/backup (#47–49). Local service verification of client review is not a hosted deploy.
- **Seven named website surfaces updated separately since #50:** Platforms, Features, Pricing, Help, Compare, Home, and Publishing guide. This is not a count of all historical website work.
- **21 four-tool parity tracks remain open:** 20 partial and one existing browser-only track (PUB-05, scoped Instagram feed preview). **Zero tracks are fully accepted.** The [matrix](FINAL-FOUR-TOOL-PARITY.md) has zero parent rows labeled “Gap”; individual features within partial tracks can still be missing.

The counts above are the audited #62 baseline. For current shipped scope after that baseline, use the [release ledger](CURRENT-RELEASES.md); small fixes and website releases don't close an end-to-end parity track.

Latest #62 evidence: stale Calendar confirmations and Undo protect newer saved edits; the public guide separates manual Ready → copy → record publication from server delivery. Checked against [tests and source in #62](https://github.com/AsadDev42/OmniSocial/pull/62); the release recorded 503 backend checks passing. This did not test a real social delivery, server deployment, or a hosted team's permissions.

## Start with three independent local checks

| First slice | What must pass | Status at #62 baseline |
|---|---|---|
| **Identity across Calendar, Queue and Compose** | Same-looking drafts in different accounts or workspaces select the exact saved ID. Edit and reload one; cancel a stale move; verify the other draft, media, date and status are untouched. Start from `qa_calendar_month_identity.py`, `qa_calendar_move_conflict.py` and `qa_queue_identity_reload.py`. | Partial. Existing identity and stale-move guards are inputs, not a whole-journey pass. |
| **Keyboard-accessible feed preview and approved reorder** | Existing account-scoped Calendar preview owns the action. Start with eligible Personal Instagram drafts. Moving must show the exact dates and accounts first, keep Queue and Calendar in agreement, and support cancel and Undo without crossing accounts, and verify the result after reload. Start from `qa_calendar_feed_grid.py` and `qa_personal_feed_swap.py`. | Personal draft move and shift is now on main (#69). Team and provider reorder are separate. |
| **Reporting scope and honest export** | Read the same exact account/date/source snapshot on screen, in CSV and in a printable report. Check missing vs zero, deliberate account changes, and no unrelated counts. Start from `qa_analytics_report.py` and `qa_analytics_print_report.py`; export formats and hosted sharing get their own checks. | Partial. Authenticated Markdown is on main (#70); CSV, Markdown and local printing do not prove native PPTX, scheduled delivery or live analytics. |

## Eight groups cover all 21 IDs

| Group and tracker IDs | Next acceptance gate and reference |
|---|---|
| **1. Publishing and calendars** · PUB-01, PUB-02, PUB-06 | Per-channel pause is on main (#71); next-slot priority and refill remain separate; account-safe bulk scheduling and recurrence. Separately verify one authorized staging send, receipt, reconnect and duplicate protection. [Buffer scheduling](https://support.buffer.com/articles/setting-up-your-timezones-and-posting-schedules-P4iSag90Fl) and [queue pause](https://support.buffer.com/articles/pausing-your-queue-12mcPkutFk). |
| **2. Composer, media and the feed grid** · PUB-03, PUB-04, PUB-05, MEDIA-01 | Exact text and media variants, alt text/covers/threads, mixed carousels, accessible reorder, import provenance, and persistence through reload/export. [Later Visual Instagram Planner](https://help.later.com/en/articles/14683585). |
| **3. Inbox, WhatsApp and CRM** · INBOX-01, INBOX-02, INBOX-03 | One approved network's inbound event → team assignment → reply receipt. Then verify routing, opt-out, approved templates and reply windows, and automation pause/handoff one provider at a time. [Hootsuite Inbox](https://help.hootsuite.com/s/article/inbox-faq). |
| **4. Team, reviews and governance** · TEAM-01, TEAM-02, GOV-01 | Two hosted workspaces and account-specific access: viewer denial, editor review, owner approval, client link expiry/revoke, audit and last-owner protection. Separate evidence for 2FA/SSO. [Buffer roles](https://support.buffer.com/en-us/articles/understanding-roles-in-your-buffer-organization-7hfOl6J4fz), [Hootsuite plans](https://www.hootsuite.com/plans). |
| **5. Metrics, competitor evidence and reports** · DATA-01, DATA-02, DATA-03 | Exact authorized analytics with dates and missing-data labels; sourced competitor observations with no invented private reach; matching native PDF/PPTX and versioned share/export. [Metricool Analytics and reporting](https://help.metricool.com/how-to-use-and-explore-the-analytics-tab-lmd52), [competitor tracking](https://help.metricool.com/how-to-add-competitors-in-metricool-sgjjg). |
| **6. Ads, Bio sites and lead flows** · DATA-04, BIO-01, BIO-02 | Read-only authorized ads metrics first; prove hosted pages and analytics, consent for lead/UGC capture, and workspace isolation. No spend, ads changes or client data. [Metricool plans](https://metricool.com/pricing/), [Later Link in Bio](https://help.later.com/en/articles/14680705). |
| **7. API, MCP and integrations** · API-01 | Document supported operations and permissions per provider, then test least privilege, retries, idempotency and retrieval across permitted media and data sources. [Buffer API](https://developers.buffer.com/guides/getting-started.html), [Metricool MCP](https://help.metricool.com/faqs-about-the-metricool-mcp-1i3w0). |
| **8. Product acceptance and UX** · UX-01 | Repeat first-run, daily and recovery journeys with each relevant role, keyboard/touch, both themes, 320/390/1440 and 200% zoom. Confirm each link and control completes the stated job. Preserve the approved identity and Calendar layout. [Owner flows](OWNER-FLOW-BLUEPRINT.md). |

## How work moves and ships

After a slice passes, begin the next unblocked slice without waiting for another “continue”. Record the slice, linked IDs, actual start/finish state, commit or PR, checks run, and remaining blockers in [Progress](PROGRESS.md). Use **Planned**, **Running**, **Verified locally**, **Live on Pages**, or **Blocked**; record hosted/provider acceptance separately. Keep the count of verified fixes distinct from track acceptance and website changes. Never infer a count for issues that have not been audited.

Every slice needs an actual user journey including recovery, adjacent regression checks, and a release check on the same build if shipped. Use distinct **browser-only**, **local backend**, **hosted staging**, and **official provider receipt** evidence. A test delivery, screenshot, or green suite does not prove a live integration.

The public Pages release must not be used to trial provider sends. Before connecting live credentials or attempting a delivery, isolate staging with its own database, scheduler, test account and explicit test recipients. Audit the queue and clear any unintended ready items before enabling the scheduler: [the scheduler](../../backend/src/scheduler.js) can reconsider recent manual-fallback posts once a provider connection becomes eligible. No customer backlog, real sender, or outbound message without scoped approval.

## Earlier owner requirements outside the four-tool count

- [Owner journey blueprint](OWNER-FLOW-BLUEPRINT.md), [requirements](REQUIREMENTS.md), [revamp roadmap](REVAMP-ROADMAP.md) and [feedback history](FEEDBACK.md) stay in force; this document does not replace them. The 19 target platform types describe scope, not 19 working provider integrations. Keep per-platform manual limits visible.
- GoHighLevel/Postly/Postiz/SocialBee/Publer are additional references. Campaigns, ads, funnels, hosted websites, qualified lead capture and the five AI specialist teams need evidence beyond the four-tool counts. For each, verify from creation through exact saved result and access boundaries. Current local builders, drafts and zip exports do not prove hosting, lead receipt, agent execution, or provider delivery.
- Follow the later instruction to leave voice/audio work out of this phase. Preserve it as a deferred requirement rather than promising a working call or a connected voice provider. The non-audio human touch and final logo remain in scope.
- Keep the requested staged QA programme, sequential agent acceptance cycle, and separate SEO/design inventories. These are tracked QA deliverables, not proof that checks have run. Count real reviewers and executed cases separately; never enforce an issue quota or count ten copies of the same check.
- Website acceptance is separate: app-native visual tokens, verified multi-page routes and honest sample visuals; app acceptance still includes exact identities, Calendar, publish/reply boundaries, persistence, role checks, mobile and real provider gates.

### Two concrete gaps with code evidence

- **Campaign launch and spend protection (DATA-04; Campaigns and backend):** the current Campaigns draft stores a cap and manually entered results; local copy is not role approval or budget enforcement. Acceptance is a server-enforced Owner decision for the exact version of budget, creative, destination and limits; a changed draft needs a new decision. Log the decision and refuse invalid states. Verify against synthetic fixtures first; no spend or launch in the browser acceptance.
- **Automatic competitor discovery (DATA-02; Accounts and Analytics):** current niche ideas and starter examples are not account-specific automatic discovery. Require a verified connected account, dated authorized sources, independent competitor inclusion/exclusion, a comparable period, an evidence-backed profile audit, and a suggestion that opens the right composer destination. Show unavailable fields when the source cannot supply them; never estimate private competitor reach.

When reusing code, assets or skill bundles, record the exact upstream repository and revision, licence, required notices, and what actually ran. The project licence does not relicense an import; prefer adapting proven components within the current app architecture over adding a bundled framework.

### Publishing format acceptance (PUB-03/04)

- YouTube: an editor's preview is not a provider-mapped title. Require an explicit title/description contract that survives save/reload, respects the documented title length, and is passed to an authorized provider test with the same content before claiming live support.
- Mastodon: do not treat the default 500-character value as proof of an instance limit. Use provider capability data where available, and verify a lower and a higher instance limit across Compose, Ready and scheduler preflight. If instance data is unavailable, say which fallback was used.
