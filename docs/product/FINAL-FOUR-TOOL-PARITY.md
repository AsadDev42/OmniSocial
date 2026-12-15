# Final parity requirement: Buffer, Later, Hootsuite and Metricool

Owner instruction, 15 December 2026: finish the existing chunks, then make
one OmniSocial workspace handle the jobs available across all four tools.
Study reusable GitHub code before writing a new component. Redesign any
app screen whose current flow cannot handle its required jobs. The public
website redesign is separate and must not advertise this roadmap as shipped.

## Evidence and definitions

- [Buffer plans](https://buffer.com/pricing), [detailed features](https://support.buffer.com/articles/buffer-pricing-and-features-6pJrOPuzIt), [channel limits](https://support.buffer.com/en-us/articles/supported-channels-LM3P7Y4zsp), [role matrix](https://support.buffer.com/en-us/articles/understanding-roles-in-your-buffer-organization-7hfOl6J4fz), [API](https://developers.buffer.com/guides/getting-started.html).
- [Later plans](https://later.com/pricing/), [plan details](https://help.later.com/en/articles/14691969), [supported formats](https://help.later.com/en/articles/14681217), [Carousel](https://help.later.com/en/articles/14682369), [Link in Bio](https://help.later.com/en/articles/14680705).
- [Hootsuite plans](https://www.hootsuite.com/plans), [supported accounts](https://help.hootsuite.com/s/article/connect-social), [publish](https://help.hootsuite.com/s/article/create-publish), [Inbox limits](https://help.hootsuite.com/s/article/inbox-faq).
- [Metricool plans](https://metricool.com/pricing/), [plan/API limits](https://help.metricool.com/plans-add-ons-and-api-access-explained-xux1u), [API network limits](https://help.metricool.com/api-limitations-per-social-network-n7zlr), [Inbox](https://help.metricool.com/inbox-manager-how-to-manage-messages-and-comments-from-metricool-s9zze), [competitor limitations](https://help.metricool.com/how-to-add-competitors-in-metricool-sgjjg), [MCP scope](https://help.metricool.com/faqs-about-the-metricool-mcp-1i3w0).

Pricing docs are technical research context, not purchase advice. Verified
examples: Buffer free currently includes three channels and ten scheduled
items per channel; Team adds scoped collaboration. Later marketing and
support describe different plan availability: do not assume a universal
free tier or copy a contradictory plan entitlement. Hootsuite’s advertised
trial is not a permanent free plan; several advanced inbox, listening and
enterprise features are sold separately. Metricool's free limits include
one brand, 20 posts per month and 30 days of analytics, with network and
add-on exclusions. Conflicting prices and region-specific packaging stay
out of public copy unless independently reconfirmed.

The matrix below is an initial capability register, not a production-pass
count. **Existing** means there is a corresponding OmniSocial route or code
in the browser build; repeat its actual user journey at final acceptance.
**Partial** means current features do not fulfil the whole job.
**Gap** means no completed flow was established. A real provider receipt,
observed account-scoped response, or a demonstrated precise restriction
is required for promotion. Sample screenshots cannot prove providers.

| ID | Capability to match | Benchmark | OmniSocial baseline | Required acceptance |
|---|---|---|---|---|
| PUB-01 | Per-channel time slots, queue refill/shuffle/pause, next slot, now, scheduled, priority | Buffer, Hootsuite | Partial: Queue, calendar and slots exist; provider delivery and queue operations need separate verdicts | Set per-account slots, pause one channel, queue/reorder/shuffle, restart, unpause without duplicates |
| PUB-02 | Week/month calendars, bulk CSV/upload, reuse across brands, repeating rules, category AutoLists | Buffer, Later, Hootsuite, Metricool | Partial: calendar, bulk entry and recycle drafts | Import mapped CSV with per-row errors; preview timing for every account; confirm scheduler never duplicates |
| PUB-03 | Per-network caption/media variants, text threads, first comment, collabs, native tags, alt text, polls, PDF/doc posts, SRT, covers | All four | Partial: basic variants, preview, first comment, platform constraints | Each officially allowed format survives save/export/reload and yields per-destination proof or exact unsupported reason |
| PUB-04 | Carousel with photos/videos, drag and keyboard reorder, actual media receipt, direct/manual handoff | Buffer, Later, Metricool | Partial: local originals; draft PR #11 Team PNG/JPEG only; live delivery not verified | Add mixed supported files, reopen exact originals, submit in exact order; failed/revoked asset stops publish; manual states stay manual |
| PUB-05 | Visual Instagram grid, tagging/labels, keep feed and scheduled order consistent | Later, Metricool | Existing local preview; verify parity | Plan several posts, reorder safely, reopen, compare grid/calendar/queue |
| PUB-06 | Approved provider onboarding and fallback, reminders, best times, app-native sounds and effects | All four | Partial: connection truth and supported fallback notes; provider paths not all tested | Wrong account never selected; unsupported type gives correct copy or mobile reminder; a manual success never marks automatic delivery |
| MEDIA-01 | Ideas library/board, CSV/RSS/cloud import, browser/share extension, design editor, media library, contributor uploads | Buffer, Later, Hootsuite, Metricool | Partial: library and composer; integrations, workflows and editor depth open | Capture idea/media through each applicable route; provenance, edit, crop/rotate, alt text, restore and permissions work |
| TEAM-01 | Multi-brand workspaces, per-channel access, team roles, approvers, notes and mentions, client calendar sharing | All four | Partial: workspace roles, team review, expiring feedback links | Editor cannot approve; viewer cannot mutate; share scope is readable; expiry/revoke/last owner enforced |
| TEAM-02 | Media/calendar access groups, external reviewers, activity timeline, scoped exports | Buffer, Later, Hootsuite, Metricool | Partial: authenticated previews/feedback; complete access-group model unverified | Two workspaces and two channels; member sees only assigned data; all invalid actions denied by server |
| INBOX-01 | Unified DMs, comments, review queues and saved replies, history, search, assignment and collisions | All four where available | Partial: manual inbox and optional WhatsApp companion; network-by-network capabilities open | Real permitted inbound event → team assignment → reply receipt → reload; no false live event |
| INBOX-02 | Automated keyword and story replies, comment-to-DM, moderation rules, pause, escalation and audit | Later, Hootsuite, Metricool | Partial: draft flows, WhatsApp setup; allowed live rules not verified | Consent and reply window checked; test execution, pause, human takeover, idempotency and real receipt |
| INBOX-03 | Routing, business hours, internal notes, PII handling, queue outcomes, CSAT, service export and CRM | Hootsuite, Metricool | Partial: CRM and companion interactions; full workflow missing | Route inbound work, mask restricted information, avoid double reply, close and report without leaking team data |
| DATA-01 | Account and post analytics, trends, best-time evidence, audience and organic conversions, compare prior periods | All four | Partial: manual records and optional fetching; no full live verification | Compare named account and range against documented source, including zeros vs missing and unavailable demographic thresholds |
| DATA-02 | Benchmarking and competitor tracking, trends, listening, sentiment, source alerts, forecasting and reporting | Later, Hootsuite, Metricool | Partial: competitor playbook and public routes; broad listening and trends unverified | Verified public sources and date windows, monitored topics, labeled limits; no private reach estimate |
| DATA-03 | Branded custom reports, PDF/PPTX/CSV/XLSX/Markdown, scheduled delivery and read-only share links | All four | Partial: CSV and local charts; multi-format scheduled reports not established | Export from one authorized snapshot; reproduce values in each file; revoke report and test opt-in delivery separately |
| DATA-04 | Paid + organic dashboard, Meta/Google/TikTok/LinkedIn/X ads reporting and ROI, optional ads management | Later, Hootsuite, Metricool | Partial: drafts and approval gate; no ad account data certified | Accounts independently authorized; verified spend/attribution displayed; no creation or budget changes during QA |
| BIO-01 | Multi-link bio site by brand, layouts, featured blocks, feed and catalog, analytics, UTM, shortlinks/custom domains | All four | Partial: local bio/sites and HTML export; hosted click tracking unverified | Publish in approved host, track real allowed events, export content, revoke and respect consent |
| BIO-02 | UGC/contributors, rights tracking, shoppable links, lead forms and CRM/export, mail/GA integrations | Later, Buffer, Metricool | Partial: local contacts/design; no general authorized connectors | Rights/consent before import, scope data to workspace, verify provider actions separately |
| API-01 | External API/MCP and integrations (Canva, Adobe, Drive, RSS, CMS, automations, reporting, CRM) | All four | Partial: built-in MCP and optional adapters, feature coverage differs | Per-action contracts and least privilege, idempotency of writes, adapter tests against documented contracts |
| GOV-01 | 2FA/SSO, audit, enterprise permissions, compliance, review monitoring, advocacy and white-label controls | Buffer, Hootsuite, Metricool | Partial: audit/roles; other capabilities need explicit release work | Test two identities and organizations; no leaks; separate product features from paid human services |
| UX-01 | Mobile full daily workflow, composer preview, accessible shortcuts, alerts and realistic empty/error states | All four | Partial: recent browser improvements; all journeys not certified | 320/390/1440, zoom, keyboard, both themes, onboarding and full product review with evidence |

Add individual network, format, permission and plan rows under these gates
before implementing each slice. Include differences like Facebook Groups
manual, Later’s YouTube Shorts scope, TikTok unaudited/private delivery and
the absence of many DM APIs. “Not available via API” means an honest
supported fallback, not a fabricated parity pass. Keep plan decisions in a
dated annex rather than hardcoding competitors’ prices into the product.

## Reuse plan: prefer proven components

Use the proven local Queue, Calendar, Composer, forms, tokens, access
checks, and test harness before adding dependencies. For any new dependency
pin a reviewed version, retain required attribution, run a small isolated
pilot and verify accessibility, performance, and local/offline behavior.

| Upstream | Verified posture | Consider reusing | Does not solve |
|---|---|---|---|
| [Konva](https://github.com/konvajs/konva) | MIT | Canvas transforms/crop/editor UI | Media rights, secure storage, upload limits, provider formats |
| [SortableJS](https://github.com/SortableJS/Sortable) | MIT | Grid and drag behavior, layered over keyboard reorder | Date, recurrence, team validation and reliable publishing |
| [Chart.js](https://github.com/chartjs/Chart.js), [jsPDF](https://github.com/parallax/jsPDF), [PptxGenJS](https://github.com/gitbrent/PptxGenJS) | MIT | Accessible chart rendering and PDF/PPTX output | Live metric sources, canonical reporting snapshot or delivery workflows |
| [Uppy](https://github.com/transloadit/uppy/blob/main/LICENSE) | MIT | Reliable media selection/upload UI if existing upload path cannot cover the requirement | Durable storage guarantees, transcoding and publishing |
| [Activepieces](https://github.com/activepieces/activepieces/blob/main/README.md) | Community code MIT; commercial directories excluded | Learn from adapter structure and scoped integration recipes | Provider approvals and OAuth credentials |
| [rss-parser](https://github.com/rbren/rss-parser) | MIT | Parse approved feed contents into draft ideas | Safe fetching rules, provenance, posting rights or automatic sending |
| [Postiz](https://github.com/gitroomhq/postiz-app/blob/main/LICENSE) | AGPL-3.0 | Architecture reference only by default | Do not copy without reviewing source obligations |
| [n8n](https://docs.n8n.io/sustainable-use-license/) | Sustainable Use License | External integration target if appropriate | Do not treat as unrestricted embeddable code |

No upstream code has been copied in this planning pass. The optional
libraries do not grant network data access or eliminate approval, rate,
storage, and consent constraints. Reuse cannot substitute for product QA.

## Execution after existing chunks

1. Freeze current working journeys with their regression evidence. Start from
   the existing product plan and list any remaining release blockers rather
   than silently calling the preceding work done.
2. Take the low-dependency work first: media editing, keyboard visual grid,
   thread and caption variants, imports and exports. Reuse proven modules
   only where they reduce the work without changing the design system.
3. Verify provider capability per account/format for publishing, messaging,
   analytics, competitor tracking and paid social. Design locked and
   unsupported states and document the free alternative before implementing.
4. Finish reports, collaboration/governance, Bio and integration coverage.
   Review each affected screen for missing primary actions, mobile density,
   and one canonical home for controls. Preserve unrelated working flows.
5. Run Product QA and Technical QA as separate gates. Report what is proven,
   restricted, not yet built, or needs user-authorized provider evidence.

### Dec 15 DATA-02 scoped release evidence

The existing Playbook comparison, CSV and Composer draft handoff now share the exact saved owned account or an explicit platform total. Missing records are not substituted. [Synthetic browser evidence](QA-COMPETITOR-ACCOUNT-SCOPE.md). Automatic discovery, comparable provider-backed evidence and measured post outcomes remain open; this does not close DATA-02 for real providers.

### Dec 15 PUB-05 scoped Calendar feed preview

Calendar now owns the feed preview; Compose and Queue link into it. The preview scopes posts to one workspace, platform and account, omits Instagram Stories and maintains the existing Calendar scheduling and Compose edit paths. [Browser evidence](QA-CALENDAR-FEED-GRID.md). Provider-sourced feed and direct grid reordering are not claimed.

### Dec 15 PUB-01 queue slot conflict scope

Composer's next queue time now isolates Personal and Team schedule conflicts for the exact platform and account, and excludes the saved post currently being edited. The loopback Week journey checks both workspaces with the same handle. This is a suggested time, not a reservation or automatic delivery. Per-channel slot templates, queue pause and real duplicate-free provider delivery stay open.

### Dec 16 PUB-02: CSV draft preview and diagnostics

The Personal Library import now previews platform, account, proposed date/time/time zone and caption before saving anything. It identifies excluded physical lines even in files with multiline fields. Queue changes while reviewing require a fresh import. The workflow remains Personal draft-only; Team import, editable column mapping, and automatic provider scheduling are not verified or included. Design references: [Buffer bulk upload review](https://support.buffer.com/en-us/articles/how-to-upload-posts-in-bulk-to-buffer-cTIhl4mv6H) and [Metricool row-specific diagnostics](https://help.metricool.com/common-troubleshooting-when-importing-csv-into-metricool-m2lcv).

A follow-up verifies equivalent UTC and Karachi times deduplicate without merging another account or a one-minute difference. This is import identity, not a provider delivery guarantee.

### Dec 16 PUB-01: Personal queue times by account

The Settings form now supports daily overrides by platform and saved Personal account, plus reset to the browser default. Composer applies the selected draft time zone and exact workspace conflict check without changing readiness. Verified at 390/1440, including backup restore and Team isolation. Unlike [Buffer's per-channel posting schedules](https://support.buffer.com/articles/setting-up-your-timezones-and-posting-schedules-P4iSag90Fl), this release originally did not include weekday schedules, shared Team settings, auto-queue, or live delivery.

**Daily slots on selected days:** the same Personal time set can now recur on selected weekdays in the draft time zone. [PR #25](https://github.com/AsadDev42/OmniSocial/pull/25) subsequently verified distinct Personal time sets per weekday. Shared Team schedules, queue pause and automatic delivery remain open.


## Dec 16 four-tool source recheck and A–Z release map

Follow [the current revamp release sequence](REVAMP-ROADMAP.md). [Buffer and Later](REVAMP-BUFFER-LATER.md) and [Hootsuite and Metricool](REVAMP-HOOTSUITE-METRICOOL.md) expand the 21 existing tracks with eligibility, source links and acceptance. These are not separate duplicate tracks or a certification that competitor accounts were logged in and exercised.

### First feature increments from the new map

- **PUB-05:** two eligible future Personal Instagram drafts for the exact same account can exchange their planned times from the existing Calendar feed inspector. Confirm both times first, then undo if the queue has not changed. Other accounts, invalid/ambiguous times, ready/synced/team posts and real delivery are outside this action. No Calendar layout changes.
- **INBOX-01/02:** WhatsApp browser eligibility checks the latest verifiable inbound customer timestamp. Closed/unknown windows and unverified templates remain non-sending; in-window test receipts are labelled as test results. This replaces an unsupported quota claim, not a provider or backend certification.
