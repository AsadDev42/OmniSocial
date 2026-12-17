# OmniSocial: from broken paths to launch

17 December 2026 · Planning deliverable, not build authorization. Start only after Asad says **start**. Based on the [reconciled r205 source](https://github.com/AsadDev42/OmniSocial/tree/a4b7b447b08689a7ba2464e5e7066cb16e58a264), [live Pages release](https://asaddev42.github.io/OmniSocial/website/), [Flow Map](../../FLOW-MAP.md), [feature register](FEATURE-BUILD-STATUS.md), [workflow registry](../workflows/REGISTRY.md) and [owner feedback](FEEDBACK.md). Preserve Antigravity fixes, existing features, approved identity, Calendar behavior and white-first shadcn/ui foundations. No visual revision is implied by this file.

## The product in one picture

A visitor can understand what works on the site, open the app, pick browser-only or a workspace, and connect one exact account. Connected jobs unlock individually; unsupported or unconfigured operations give a concrete recovery step. Accounts owns provider connections. Work splits into four lanes:

- **Publish:** Compose → content/media and per-network preview → Calendar/Queue → Team or guest approval → provider receipt or labelled manual handoff.
- **Respond:** Inbox → exact receiving account → conversation or post/comment thread → person assigned → reply, delivery result, follow-up. WhatsApp rules live separately from the conversation; rules never override human takeover.
- **Measure:** Analytics → selected workspace, exact account(s) and dates → sourced metrics, comparison and report → suggested draft. Manual and connected data have different provenance.
- **Grow:** Competitors/Contacts/Outreach → evidence, consent or opt-out → campaigns/ads planning or Sites & Funnels → human approval before external action. Core changes never remove existing workflows.

Use one information architecture across sidebar, mobile, command palette and deep links. Keep one primary home per action; shortcuts preserve context instead of creating a second writer. Empty, loading, error, data and permission states must describe the next real step. Preserve desktop/mobile back and reload, draft persistence, identity boundaries and local-first use.

## What the user cannot see today

| Symptom | What the audit established | First complete journey |
|---|---|---|
| No WhatsApp messages | The static app ships a WhatsApp module. Real threads depend on an authenticated workspace and a separately configured, reachable WhatsApp companion/official provider. This turn did not inspect personal messages, connect credentials or verify a hosted account. | Connect and verify one opted-in test number, receive one test message, see the exact thread in OmniSocial, open and reply within the allowed window, then see the receipt. Clear setup, empty, expired and disconnected states; handle refresh/reconnect and pagination beyond the present 100-thread/100-message boundary. |
| No Instagram/Facebook DMs or live Comments | Manual Inbox can log records and draft/copy a response; this is not provider-backed sync. Public YouTube read support is separate. A composer’s “first comment” is not incoming comments. Existing comment-to-DM rules can display enabled without an exact verified connection; add an account check and default to a draft if unavailable. | Official permissions and authorized test accounts → inbound DM/comment → correct account/thread → reply or documented limit → receipt. Manual work remains usable and is never shown as live. |
| No useful Analytics | Manual reporting exists and native analytics routes are mounted. Browser evidence showed live/GitHub refresh scope was missing the selected workspace on writes; real metric access and historical data are account/permission dependent. | After connect, pick an account and dates, request metrics into that same workspace, show source and last successful refresh, compare like-for-like and export matching values. Missing data is not zero; a failed refresh never replaces known results. |
| Account and review navigation feels disconnected | Legacy Connections still opens a separate hidden route on the deployed baseline. In the Queue, one Review shortcut widened the selected account and day while the other did not. | One Accounts home; old links and return still work. Review stays scoped. Unknown publish outcomes must not automatically resend. |

Baseline quality signals: 766/766 backend tests on fixtures, 172/172 strict OpenSpec items and 13/13 approved brand files; these do **not** prove deployment of a backend or a live provider. Browser runs reproduced the Queue and Analytics problems above. Existing broader browser tests exposed stale layout/metadata assertions at baseline; reconcile those with protected requirements rather than silently counting them green.

## Support is a product workflow, not a FAQ link

Owner clarification, December 17: this is a proper app and website revamp, not polish. Keep the Help and FAQ content, but do not count it as in-product Support. The [current Help page](https://asaddev42.github.io/OmniSocial/help.html) and [FAQ](https://asaddev42.github.io/OmniSocial/website/faq.html) guide users through setup; this audit did not find a customer ticket flow in the current app, Help, or main backend routes.

**Placement and flow:** Help and Support is one app destination, linked from connection, Inbox, published-post, billing, and analytics errors with the module context already selected. Marketing visitors can reach Help & Support without a workspace. Keep “report a product problem” distinct from the social Inbox. A customer can read a troubleshooting guide or send a private ticket, get a reference only after persistence succeeds, see updates, reply and reopen. An authorized support operator can triage, respond and close, without broad access to customer workspaces. Add a status page only once it reflects a real source; do not invent service availability or response times. No paid helpdesk is required.

**Safety and acceptance:** Confirm unauthenticated access for account-lockout assistance separately from signed-in ticket history. Include app version and error category only by default; preview and redact optional diagnostics, never automatically attach tokens, cookies, private messages, client records or full raw request logs. Test retry without duplicates, visibility across two unrelated users/workspaces, scoped support roles, accessible new/empty/loading/error states, update delivery or clearly labelled manual fallback, and reopen without losing the thread. The support workflow belongs in chunk 27 before visual redesign, and its public discovery/links are rechecked in chunk 30. The plan still has 32 chunks.

## Ten competitors: detailed inventory

Public evidence and scoped workflow acceptance, not a claim about private functionality. For each operation use the vendor's actual product/support source, network/account type, entitlement and limitations. Maintain existing feature IDs in the [current feature register](FEATURE-BUILD-STATUS.md) and record `local`, `fixture`, `wired`, `gap`, or `live authorized proof` independently. Vendor features documented as planned or third-party/paid products are not shipped capabilities or required purchases. Named integrations trigger a path audit, not a blanket claim of full parity.

### 1. Buffer
[Plans and comparison](https://buffer.com/pricing) · [Channel-by-feature matrix](https://support.buffer.com/en-us/articles/supported-channels-LM3P7Y4zsp) · [API](https://support.buffer.com/articles/what-is-buffers-api-GtIYIQilz5) · [Community](https://buffer.com/community)
- **Create:** Ideas board and tags, saved drafts, templates/captions, text assistant, sharing/browser capture, media upload/reuse, alt text and video covers. Composer customizes per network, previews, threads, timed first comments and hashtags where supported.
- **Publish:** Channel groups, slots, account-level queue, next slot or exact time, pause, duplicate/reuse and calendar; reminder/manual delivery remains different from automatic publishing.
- **Team:** Collaboration, workspace roles, draft review/approval and notes. Preserve access limitations when using public API/MCP or browser links.
- **Engage and report:** Community comments, mentions where supported, saved replies, AI suggestions, priority/filter/resolve/reopen, comment-to-draft, insights, custom/branded reports, links/UTMs and Start Page. Treat announced comment insights as announced.
- **Channels:** Facebook Pages, Instagram Business/Creator, X, LinkedIn Profiles/Pages, Pinterest Business, TikTok, Mastodon, YouTube Shorts, Threads, Bluesky, Google Business Profile and Substack Notes. Not every channel exposes analytics or comments; Start Page is not API-managed. Notes are not Substack newsletters.
- **Integrations:** REST API/actions and [official Buffer MCP](https://developers.buffer.com/guides/integrations/mcp.html); Canva, Drive/Photos, Dropbox, OneDrive, Unsplash, Bitly, WordPress, Raycast, IFTTT, Zapier, Make and n8n are separate flows.
- **OmniSocial test:** Compare activity, publishing and comments per connected network; implement missing Substack Notes formats/handoffs without turning a copy action into delivery. A reviewer must be able to trace an inbound comment to an unscheduled reviewed draft.

### 2. Typefully
[Product](https://typefully.com/) · [Destinations and formats](https://support.typefully.com/en/articles/8728077-what-and-where-can-i-publish-with-typefully) · [Planned posts](https://support.typefully.com/en/articles/16213506-planned-posts) · [Changelog](https://typefully.com/changelog)
- **Create/publish:** Focused thread editor, thread ending, mentions, polls, PDF on LinkedIn, AI alt text, post previews, tags/pins, per-network edits and shared drafts. Calendar, planned-but-not-ready posts, natural language timing, launch-together workflows, delayed quote and auto-plug/repost. Never let dragging a planned item send it.
- **Team/data:** Shared calendar and social sets, @mentions/comments, public preview/draft links, Slack notifications, analytics, keyboard shortcuts, backup, macOS app, AI style/chat.
- **Networks and integration:** X, LinkedIn, Bluesky, Threads, Mastodon and Substack Notes per support matrix; X Articles need X Premium. API, [MCP](https://support.typefully.com/en/articles/13128440-typefully-mcp-server), agents/skills and Slack each need capability tests; the API/MCP lists do not automatically inherit Substack Notes support from the UI.; validate current conflicting format documentation before enabling delivery.
- **OmniSocial test:** One draft with ordered parts, per-platform variants and annotations survives reload; move the original and confirm the dependent action follows only when allowed. Separate external/public reviewer notes from private notes.

### 3. Later
[Plans](https://later.com/pricing/) · [Network/format matrix](https://help.later.com/en/articles/14681217) · [Social sets](https://help.later.com/en/articles/14685761) · [Inbox limits](https://help.later.com/en/articles/14676545)
- **Create/publish:** Social Sets, visual grid/drag scheduling, caption bank, hashtags, tags/locations/products, audio/video/image tools, personalized times, trends, AI, browser capture and Canva; media libraries grouped by access and UGC sourcing with rights.
- **Team/analytics:** Comments/activity, client approvals, calendar and asset permissions, shared reports, organic and paid Meta reporting, benchmarking, social listening/sentiment per product tier, authentication/SSO.
- **Growth:** Link in Bio pages and product feeds, affiliate workflows, Mailchimp and relevant creator campaign features; do not conflate Later Creator and Later Social entitlements.
- **Channels:** Instagram, Facebook, Pinterest, TikTok, LinkedIn, Threads, YouTube Shorts and Snapchat. Later’s current Social Inbox guide documents Instagram/Facebook DMs and comments and TikTok comments; check any other selection against its exact capability. No native Later MCP was established by the sources reviewed here.
- **OmniSocial test:** Reorder visuals without changing unrelated Queue records; preserve media rights, variants, caption and metrics provenance, and distinguish report/UGC support by account.

### 4. Planable
[Plans](https://planable.io/pricing/) · [Approval workflows](https://planable.io/approvals/) · [Collaboration](https://planable.io/collaboration/) · [Integrations](https://planable.io/integrations/)
- **Create and plan:** Sync or customize captions, previews, draft/labels/campaign planning, universal content alongside social, shared and multi-brand calendars, recurring publishing work, approved scheduling. Its product nav lists Facebook, Google Business, TikTok, YouTube, Instagram, Pinterest, LinkedIn, Threads and X; other content can be planned without implying autopublish.
- **Team:** Workspace permissions, optional/required/multilevel approvals, group review, clear approval state, internal-only notes, annotated text, suggestions, versions and restore, post lock, client review and feedback.
- **Data and integration:** Analytics/reports, inbox, competitor intelligence and listening with plan boundaries; Canva, Slack, Zapier, [Public API](https://help.planable.io/hc/en-us/articles/27638359236508-How-to-connect-and-use-the-Planable-Public-API) and [MCP for Claude/ChatGPT](https://help.planable.io/hc/en-us/articles/27538577098780-How-to-connect-Planable-MCP-to-your-AI-tools). MCP can act, so enforce workspace rights on every write.
- **OmniSocial test:** Revision invalidates prior decisions, guests never get private notes, each stage records who approved what, and disabled/unsupported operations cannot publish.

### 5. Pallyy
[Detailed plan grid](https://pallyy.com/pricing) · [Networks](https://pallyy.com/integrations) · [Inbox](https://pallyy.com/features/inbox) · [Public API](https://pallyy.com/features/api)
- **Planning/publishing:** Client social sets, shared calendar, grid reorder, calendar notes and import, queue/time slots, ideas, clone/labels, alt text, first comments, covers, hashtags, product/creator/location tags; media folders, formats and previews.
- **Support and workflow:** Instagram, Facebook, LinkedIn, TikTok, Pinterest, Google Business Profile, YouTube, X, Threads and Bluesky publishing varying by format. Inbox advertises DM/comment/mention/review support for a narrower network set, filters, tags, assignee, archive/bulk actions. Track channel-specific Google reviews and client vs teammate access.
- **Team/data/integration:** Client/team approvals, shared sets and calendars, analytics/benchmarks, custom reports, bio pages, AI captions, unified REST API. [Official Pallyy MCP](https://pallyy.com/features/mcp) covers sets, drafts, media, calendar notes and Pinterest boards; its documented tools do not expose analytics or Inbox replies.
- **OmniSocial test:** Import calendar twice once only, revoke shared link immediately, route assignment and filters to the exact account, and don't expose private notes or publish merely by planning.

### 6. Metricool
[Plans](https://metricool.com/pricing/) · [Metrics](https://help.metricool.com/your-metrics-in-metricool-full-guide-pcwam) · [Competitors](https://help.metricool.com/how-to-add-competitors-in-metricool-sgjjg) · [MCP](https://help.metricool.com/faqs-about-the-metricool-mcp-1i3w0)
- **Planning:** Brand groups, queue/Autolists and recurring content, formats and per-network times, AI writing, Canva/Drive media, calendar/time slots and tags.
- **Engagement and team:** Inbox messages, comments, review coverage, saved replies and DM Flows; brands have separate access, roles, approval and client viewing. Check real inbox permissions rather than inferring from publishing permissions.
- **Measurement and growth:** Post/account analytics, competitor tracking, report templates/scheduling and PDF/PPT, links/clicks/Smartlinks, ads read and management (Meta, Google, TikTok), campaign monitoring, reporting integrations and white-label at the right entitlement.
- **Channels and integration:** Main social services Instagram, Facebook Page, Threads, X, Bluesky, LinkedIn, Pinterest, TikTok, YouTube, GBP and Twitch are not all equally supported for publishing. API, MCP, Looker Studio, Zapier, Make and n8n; MCP has explicit exclusions for Inbox, Autolists, external media files and ad/Smartlink management.
- **OmniSocial test:** Filter and export the same scope, refresh exact workspace, verify owned and comparable competitor metrics and make report failure visible. Never claim competitor private reach.

### 7. Publer
[Plans with feature detail](https://publer.com/plans) · [Network guidance](https://publer.com/help/en/article/npoun1/) · [API](https://publer.com/docs/)
- **Scheduling:** Account/workspace grouping, previews and native formats, drag calendar, bulk upload, queues/slots, recurring/evergreen, expiring/recycling variants and Spintax, threaded posts and first comments, history, browser share.
- **Create/measure:** Media library/storage, image/video options, watermarks, signatures, tags and trends/news, AI prompts, hashtags and performance, competitor analysis, reports and best times. Linkie builds a link-in-bio from content; RSS automations are not equivalent to loading a local file.
- **Team/integration:** Workspaces, permissions, collaboration and approvals; API/MCP eligibility differs by plan. API supports Facebook, Instagram, X, LinkedIn, Pinterest, YouTube, TikTok, GBP, WordPress, Telegram, Mastodon, Threads and Bluesky. Facebook Group options and X cost must not be copied as a free, verified direct route.
- **OmniSocial test:** Prove hosted RSS/queue reuse without duplicates, template/repeat edits keep dates and variants, UI preserves first comment and media, and unsupported delivery has a manual path.

### 8. Postiz
[Guide and features](https://docs.postiz.com/general/introduction) · [Exact platform table](https://docs.postiz.com/general/platforms/overview) · [Plans](https://postiz.com/pricing) · [Code and licence](https://github.com/gitroomhq/postiz-app)
- **Channels, editor and calendar:** Connect/manage, client groups, exact time slots, global vs per-channel overrides, native media/video/AI and formatting, drafts, links/validation, chained comments and delayed thread parts, calendar views and move/edit/delete/recover IDs, analytics/metrics from supported providers.
- **Team/data:** Plans, workspace/team, roles, sets/signatures, named client connection links, calendar/history, [feedback-only approval links](https://docs.postiz.com/general/approvals), analytics and reusable media. Do not infer administrator approval from a guest feedback link.
- **Automation and integrations:** [RSS to reviewable scheduled drafts](https://docs.postiz.com/general/automations/auto-post-rss), [Plugs](https://docs.postiz.com/general/automations/plugs) with network-specific actions, webhooks, third-party media/AI chat or clips, self-hosting, Public API/SDK, CLI/skills, embedding, MCP/agents. Agent names are not distinct API capabilities.
- **Catalog:** Includes the main social feeds plus blog/newsletter/community and niche channels such as WordPress, DEV, Hashnode, Listmonk, Slack, Discord, Lemmy, Nostr, Farcaster, Dribbble, Twitch, Kick, Whop, VK, MeWe and Skool. Public intro, nav and platform table count different scopes. Compare row by row; Skool requires a safe manual fallback, not copying credential/session access.
- **OmniSocial test:** Audit already-mounted r205 phases rather than rebuild them. List connection, publish and analytics independently per platform, including no-service states. Verify drafts from RSS/clips and external action gates; copy no incompatible source code.

### 9. Vista Social
[Plans and comparison](https://vistasocial.com/pricing/) · [Engagement by network](https://support.vistasocial.com/hc/en-us/articles/25311040215195-Which-engagements-does-Vista-Social-support-for-each-network) · [MCP post capabilities](https://support.vistasocial.com/hc/en-us/articles/50115412758683-Post-customizations-available-per-network-via-Vista-Social-s-MCP)
- **Publishing/operations:** Planner, content creation and platform particulars, multi-stage/external approvals, bulk media/workflows, reporting, brand-scoped Vista Work projects/tasks, employee advocacy, organization/team roles.
- **Inbox/listening:** Messages, comments, reviews and supported network reactions; mentions, listening by brand/topic, reputation reporting, escalation and DM automations/leads. Broader web/news listening is separately priced.
- **Growth and data:** Paid ads account management, cadence/report delivery, benchmarks/content analysis, Vista Page links and landing/microsites, white-label and client connection links, brand training/knowledge, Ask Vista tools/agents/skills, API/MCP and business integrations. Admin joins and SSO remain different from day-to-day contributor permissions.
- **Scope:** Refer to specific network cells, including Reddit, Bluesky, YouTube, TikTok and business/listing reviews. Publishing customizations mention Snapchat/Vimeo but do not imply identical Inbox access. Integrations and feature entitlements vary.
- **OmniSocial test:** Prove separate draft/review/assignment roles; record real conversation receipts and opt-outs, ensure brand knowledge stays scoped, and require explicit authorization for ads or messages.

### 10. FeedHive
[Ten publishing networks](https://docs.feedhive.com/questions/which-social-networks-does-feedhive-support) · [Full plan grid](https://www.feedhive.com/pricing) · [Workflow Builder](https://www.feedhive.com/features/workflow-builder) · [Social Inbox](https://www.feedhive.com/features/social-inbox)
- **Publishing and creation:** Draft editor, format previews, recurring/category posting plans, smart queues, reusable templates/variables, first comments, short links with tracking/custom domains, writing controls and AI voice guidance.
- **Automation:** Inbound webhook → scoped draft → destination/label → scheduled and explicitly permitted publish; outbound lifecycle notifications, conditional post-publish follow-up, optional approval and test previews. [FeedHive MCP](https://docs.feedhive.com/mcp) is workspace-scoped and covers templates, reports, drafts and supported Inbox actions; it does not imply upload-byte, publish-now or workspace-management support. Publishing networks: Instagram, Facebook, LinkedIn, X, TikTok, YouTube, Threads, Pinterest, Google Business Profile and Discord; Facebook Groups excluded.
- **Team/reporting:** Workspace/member permissions, review and approval, inbox actions by network, account/post analytics, white-label, content history and provider limits.
- **OmniSocial test:** Replay never sends twice, a threshold cannot act on an unverified post, link attribution stays scoped, previews do not send and missing integration is labelled rather than mocked as complete.

## Exact roadmap: 32 chunks

These are the planned work units, not 32 shipped features. Inventory rows already collected above are not complete vendor parity. Doing 1–11 creates the checkable backlog; 12–27 resolves wiring and jobs; 28–30 changes design; 31–32 proves readiness. On authorization, proceed through chunks without routine pauses, keep existing MDs updated, and use GPT‑6.3 Astra Ultra for delegated work where selectable.

| # | Work and acceptance |
|---:|---|
| 01 | Buffer operation map: every documented plan/format/channel/integration row linked to its supported scope, OmniSocial evidence or missing-action test. |
| 02 | Typefully operation map: threads/dependencies, planned calendar, team reviews and API/MCP roles each get an acceptance row. |
| 03 | Later operation map: Social Sets, media rights/UGC, analytics, creator product boundary and limited Inbox. |
| 04 | Planable operation map: multilevel approval, annotated feedback, share and non-social content; API/MCP writes use exact scope. |
| 05 | Pallyy operation map: sets, shared calendar, Instagram metadata, Inbox/reviews, API and report handoffs. |
| 06 | Metricool operation map: brands, analytics/competitors, planner, Inbox, ads and API/MCP limitations. |
| 07 | Publer operation map: RSS, scheduled variants, recycling, media, collaboration and network/API entitlements. |
| 08 | Postiz operation map: catalog by operation, client connections, editor, Insights, agents, API/MCP and safe manual alternatives. |
| 09 | Vista Social operation map: reputation, listening, work, advocacy, brand knowledge and approvals. |
| 10 | FeedHive operation map: recurring plans, conditions and webhooks, scoped Inbox, reports and white-label. |
| 11 | Requirements crosswalk: deduplicate shared jobs; protect OmniSocial-only work; record present/partial/missing and source, plan, scope, dependency and test for each row. |
| 12 | Baseline and architecture: exact Git/Pages build, paths and API/database/MCP contracts, capability registry and permissions. Review deploy boundaries and safe migrations. |
| 13 | Core flow map and duplicate/dead wiring: new user, creator, editor/admin, guest and recovery; resolve unowned buttons and preserve old URL meanings. |
| 14 | Navigation spine and Accounts: one home for connections; test deep links, login/return, Back/Forward, reopen and account identity. |
| 15 | Setup, roles and data safety: local vs online, connection verification and disconnect, conflicts, idempotency, two-workspace permissions, recovery, backup/restore and notification behavior. No real side effects during QA. |
| 16 | WhatsApp channel setup: authenticated workspace, selected number and companion health; no saved configuration labelled connected without verification. |
| 17 | WhatsApp Inbox: real received conversation, search/filters, unread and correct names/number; history and refresh after reopen, owner-approved test data only. |
| 18 | WhatsApp reply: explicit operator send, supported windows/templates, held draft on errors, verified provider receipt on authorized test number. |
| 19 | WhatsApp automation: rule preview, pause per rule/thread, audit records, no duplicate reply and human takeover wins; default test is simulation. |
| 20 | Instagram/Facebook DMs: official Meta permissions and test workspace, one Inbox conversation view, correct actions on supported threads plus restriction/recovery. |
| 21 | Comments, replies and reviews: account/post/thread ownership, provider-specific inbound scopes, saved/internal notes and reply-to-reviewed-draft. |
| 22 | Live Analytics: correct workspace and exact account/read/write scope, account and post metrics, source/time indicators, retry/stale response prevention. |
| 23 | Reports, competitor insights and ads data: normalized comparisons/exports, explainable recommendations, missing metrics not zero, read-only reports first. |
| 24 | Composer and Media: format-level file/media validation, previews, threads/alt text and save/reload/export; supported/manual case per operation. |
| 25 | Queue/Calendar, scheduler and recovery: scope-safe review, date/timezones, paused/disconnected accounts, attempt-bound recovery and no auto-resend from uncertainty. |
| 26 | Team and client approval: workspace invite and roles, version-bound decisions, staged approval where required, guest link scoping/revocation and persistence. |
| 27 | Help & Support, additional parity and growth integrations: verify ticket→operator reply→reopen before design; reviewed RSS/clipper, automation, API/MCP, links, listening, campaigns, sites/funnels; each missing operation links to a test or logged provider limitation. Never silently cut features. |
| 28 | Readiness and app navigation design: only after the wiring gate; choose the simplest working architecture, rebuild sidebar if necessary, preserve canonical URLs, identity and Calendar layout. |
| 29 | App screens redesign: accessible shadcn/ui layout across tabs, empty/error recovery, desktop/mobile/sharing, with before/after proof and no feature loss. |
| 30 | Marketing website redesign: multi-page visitor flow, honest capability and limits, real visuals, working tools/discovery, sitemap/SEO/accessibility and mobile navigation. |
| 31 | Product and technical QA: independent owner-style journeys, scoped providers, permissions and persistence, desktop/mobile/accessibility, code/contract/performance and the requested 40-review program. No reuse of past counts as fresh evidence. |
| 32 | Launch gate: confirm test reports, exact main revision and public deployment, operational recovery/rollback and authorized live/provider gates. If a live service is untested, say exactly what remains rather than calling it launch-ready. |

**Start condition:** Asad approves this plan to start implementation. Existing local fix prototypes are not deployed. Do not schedule work or ask him to repeat requirements. The first status after start should distinguish published work, locally proven behavior, and external service gates.
