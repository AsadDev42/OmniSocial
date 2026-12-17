# OmniSocial competitor operations evidence

The [Dec 17 re-verification](REVAMP-REVERIFY-2026-12-17.md) records fresh competitor deltas, current r217 proof and unresolved acceptance. Do not mistake a previously implemented or synthetic flow for provider delivery.

17 Dec 2026 • active run authorized by owner. [Blueprint and acceptance order](OMNISOCIAL-BLUEPRINT.md). Public competitor claims are reviewed as evidence, not live-account testing. “Local” is not published; “Wired” is not proven. Each row must have a comparable job, current OmniSocial observation or named gap, and a test.

## Chunk 01 — Buffer

Official evidence: [plans](https://buffer.com/pricing), [channel matrix](https://support.buffer.com/en-us/articles/supported-channels-LM3P7Y4zsp), [scheduler](https://support.buffer.com/articles/scheduling-posts-4Qdld7giAZ), [Community](https://buffer.com/community), [API](https://support.buffer.com/articles/what-is-buffers-api-GtIYIQilz5), [MCP](https://developers.buffer.com/guides/integrations/mcp.html), [roles](https://support.buffer.com/en-us/articles/understanding-roles-in-your-buffer-organization-7hfOl6J4fz). The official [Start Page notice](https://support.buffer.com/articles/using-start-page-with-buffer-vvu8iGZ8Qa) takes precedence over general feature tables: new sites ended November 4; existing edits ended November 30; unmigrated sites begin coming down February 2, 2027. Preserve OmniSocial's own bio/sites capability but do not treat retired new creation as a current Buffer feature. Otherwise supported operations remain subject to plan, account type and provider limits.

| Operation | Buffer distinction | OmniSocial evidence/next test |
|---|---|---|
| B01 Connect/profile types | Multi-account per network; some variants are publishing-only. | Accounts lists catalog; provider status not proven universally. Check exact connect/reconnect/disconnect and role scope per account. |
| B02 Queue/time | Per-account slots, exact schedule, now, next slot, queue order and pause. | Queue/Calendar and slots exist; test pause/resume without catch-up, timezone/DST and write/read from same scope. |
| B03 Notification handoff | Some networks/formats are reminder/manual, not automatic. | Manual copy exists. Test prepare reminder then operator-confirmed publication without manufacturing receipt. |
| B04 Composer | Draft autosave, customization per network, preview, threads, first comment, hashtags. | Variants/preview wired; demonstrate format-specific read/save/reload/export then authorized delivery or explicit fallback. |
| B05 Media | Original uploads/reuse, alt text, covers and supported crop/format options. | Library and media controls exist. Preserve originals and each channel's selected derivative through approval and publish path. |
| B06 Ideas and tags | Idea capture/board, templates, tags and content reuse from draft, browser extension or integration. | Local Ideas and reviewed webpage handoff exist; native share workflow remains separate. Test save to correct workspace without sending. |
| B07 Community | Comment filter, reply, saved response, resolve/reopen, priority and turn reply into a draft where offered. | Manual Inbox and public YouTube read path are not provider reply/management. Add exact account receipt, permission and reviewable draft handoff. |
| B08 Analytics | Basic Sent vs Insights, per-network/plan metrics, reports, own-account history. | Manual reports and native endpoints differ; prove date/account/source, authorized historical import, deduplication, report totals and offline visibility. |
| B09 Collaboration | Membership and per-channel rights, contribution/approval access, notes and draft review. | Team/guest flows exist. Prove invite, permission, actor changes and revision-bound approval at server and UI. |
| B10 API/MCP | Distinct API capabilities and MCP tools, not wholesale product access; experimentation is not general availability. | Local and HTTP MCP wired. Verify read tools match selected workspace; capabilities not granted by scope cannot write; no hidden fallback to another account. |
| B11 Integrations | Drive/Photos, Dropbox, OneDrive, Canva, Unsplash, Bitly, WordPress, Zapier, Make, IFTTT, n8n and agent clients are different operations. | Do not infer from a list of logos. Each integration requires a tested entry point, supported media/URL, correct account and explicit review; keep fixtures distinct from live services. |
| B12 Bio pages | Legacy Start Page migration; not new Buffer onboarding. | Keep OmniSocial Sites/Bio. Verify create/preview/export, explicit consent for forms, portability and no copied customer data. |
| B13 Auth/support | Roles, account verification, 2FA/recovery/help; community audience management differs from product support. | Existing auth/help not full private support. Test lockout flow, least-privilege access and protected ticket lifecycle. |
| B14 Substack Notes | Notes only; no long-form newsletter issue. | Absent in current catalog. Add manual-first requirement before provider availability; resolve supported formats independently. |

### Buffer network-specific test boundaries

[Official table](https://support.buffer.com/en-us/articles/supported-channels-LM3P7Y4zsp) separates product surfaces. Translate to operation-specific test rows, not a single “connected” check.

- Facebook Page: publish/Insights/Sent/Community; Groups: notification only, limited Sent, no Community/Insights. Facebook personal is not a channel.
- Instagram Business/Creator: all four surfaces, format restrictions apply; personal: notification only, no analytics/Community. Check Stories/Reels analytics omissions instead of inventing a number.
- X: publish and Community plus Insights, some Sent metrics paid. LinkedIn profile and Page: all four; Groups not supported.
- Pinterest business: publish/Insights/Sent, no Community. Pinterest personal: publish only. TikTok: direct or notification depending operation, Insights/Community and limited Sent.
- Google Business Profile: publish and Community, not Insights/Sent. YouTube scope is Shorts; Mastodon and Threads span all four; test real per-format support separately.
- Bluesky: publish/Insights/Community, no basic Sent metrics in the table. Substack: Notes with analytics, no Community. Start Page is retiring; exclude it from new-user parity totals.

Evidence completed for this declared public scope; competitor paid/signed-in features and provider receipts remain untested. See gaps in blueprint chunks 14–27. This is a documentation chunk only.

## Chunk 02 — Typefully

Official sources: [Typefully source 1](https://support.typefully.com/en/articles/8728077-what-and-where-can-i-publish-with-typefully), [Typefully source 2](https://support.typefully.com/en/articles/13128440-typefully-mcp-server), [Typefully source 3](https://support.typefully.com/en/articles/16213506-planned-posts), [Typefully source 4](https://support.typefully.com/en/articles/8717333-collaborating-in-teams). Scope: documented operations and named account/role limits only; no paid-account or live-provider proof.

| Operation | What the competitor documents | OmniSocial baseline and acceptance check |
|---|---|---|
| 02.1 Destinations | X, LinkedIn profile/Page, Threads, Bluesky, Mastodon, Substack Notes; publish surfaces differ from MCP | Catalog lacks Substack Notes. Test one allowed payload and manual fallback, not newsletter publishing. |
| 02.2 Planned vs scheduled | Date on a draft without permission to send, with expiry/unschedule behavior | Queue and draft exist; test dated draft never auto-promotes while calendar or date changes. |
| 02.3 Advanced editor | Nested/thread pieces, preview, poll/LinkedIn PDF, per-platform variation, alt text, delayed quote | Preserve exact piece order, media alt text and local variants across save/reload; delay follows parent revision/time where supported. |
| 02.4 Collaboration | Social Sets, read/write/publish/admin roles, shared drafts, comments/mentions, ownership transfer | Team system differs; require consented transfer with drafts/schedule/analytics, close prior access and suppress publishing until safe. |
| 02.5 API/MCP and notification | Scoped drafts/posts/assets/sets and lifecycle actions, Slack and assistant setup | Verify complete analyst/drafter/reviewer role actions; Substack parity not inferred, no writes on read-only credentials. |
| 02.6 Analytics and writing | X-centric analytics, AI style/rewrites and downloadable data | Require provenance, date/owner binding, export match, clear disabled provider states. |

## Chunk 03 — Later

Official sources: [Later source 1](https://help.later.com/en/articles/14681217), [Later source 2](https://later.com/pricing/), [Later source 3](https://help.later.com/en/articles/14676545), [Later source 4](https://help.later.com/en/articles/14686465). Scope: documented operations and named account/role limits only; no paid-account or live-provider proof.

| Operation | What the competitor documents | OmniSocial baseline and acceptance check |
|---|---|---|
| 03.1 Destinations | IG, FB, Pinterest, TikTok, LinkedIn, Threads, Shorts, Snapchat; profile and format restrictions | Separate account/format/publish/analytics test, do not infer DM rights. |
| 03.2 Planner and media | Visual feed/calendar, Social Sets, saved captions, covers/audio/Canva, personalized times | Local feed reorder exists; check it preserves queue date and does not publish. Verify original media and provider variants. |
| 03.3 UGC | Collect source material with content rights and access group boundaries | Library is not a rights manager alone; imported source must remain attributed and unavailable for publishing without permission. |
| 03.4 Team | Shared calendars and access groups, approval and external feedback, user notifications | Client link must not act as owner approval; drafts are visible only to intended roles. |
| 03.5 Engagement | IG/FB DMs and comments; TikTok comments; no general all-network inbox | Provider inbox missing in OmniSocial manual channel. Verify assignment, reply and receipt in exact test account. |
| 03.6 Growth and reporting | Link in Bio, affiliate/Creator product, Pinterest and Meta paid reporting, share and segmentation | Scope clearly before secret/share actions, verify each metric/export and separate creator-marketplace obligations. |

## Chunk 04 — Planable

Official sources: [Planable source 1](https://planable.io/pricing/), [Planable source 2](https://planable.io/approvals/), [Planable source 3](https://help.planable.io/hc/en-us/articles/21715422567708-Social-media-platforms-supported), [Planable source 4](https://help.planable.io/hc/en-us/articles/21715458842652-Share-content-with-external-collaborators). Scope: documented operations and named account/role limits only; no paid-account or live-provider proof.

| Operation | What the competitor documents | OmniSocial baseline and acceptance check |
|---|---|---|
| 04.1 Publishing | FB Pages, LinkedIn, IG, X, GBP, YouTube, TikTok, Pinterest, Threads with supported types | Non-social content may be calendared without publishing. Cross-check preview and file constraints per format. |
| 04.2 Approvals | Optional/required/multilevel flows, revisions, locking and client view | Current Team and feedback-only link not equal to ordered gates; prove revision invalidation and safe private scope. |
| 04.3 Annotations | Collaborative post comments, suggestions and internal notes | Separate a comment on content from a decision; prove comments anchor to version/media and stay private. |
| 04.4 Shared views | Saved filter and client links for calendar, list or feed | Build for exact date/labels, revoke and expire without broadening; avoid duplicate Calendar home. |
| 04.5 Engage/listen | Comments for narrower networks; FB/IG DMs; social listening distinct from publishing | Verify provider operations by account and permission; public data not automatically reply-capable. |
| 04.6 Integrations | REST/MCP workspace-scoped editing/review plus Canva, Zapier and Slack | Test role and destructive operation limits; no bypass through API approvals. |

## Chunk 05 — Pallyy

Official sources: [Pallyy source 1](https://pallyy.com/pricing), [Pallyy source 2](https://pallyy.com/features/calendar), [Pallyy source 3](https://pallyy.com/features/inbox), [Pallyy source 4](https://pallyy.com/features/mcp). Scope: documented operations and named account/role limits only; no paid-account or live-provider proof.

| Operation | What the competitor documents | OmniSocial baseline and acceptance check |
|---|---|---|
| 05.1 Social sets | IG, FB, LinkedIn profile/Page, TikTok, Pinterest, GBP, YouTube, X, Threads, Bluesky | One exact client/brand scope, 10 networks versus social-set account types; request profile permissions per operation. |
| 05.2 Calendar | Google Calendar import, notes recurrence, shared client calendar | Test calendar replay and date zones, revocation and draft safety. No visual Calendar replacement. |
| 05.3 Media | Per-network covers, alt text, grid/IG tags, clone media folders | Show target client and permissions, copy only selected assets, preserve source and prohibit accidental cross-client reuse. |
| 05.4 Inbox | Narrow DM/comment/mention/review coverage with assignee, archive/resolve | Current local log not hosted Pallyy equivalent; test actual inbox transport and receipt by exact type. |
| 05.5 Reports and approval | Client/team approvals, social-set roles, analytics/custom reports and link in bio | Prove private workflow sharing, export scopes and explicit manual status where online provider unavailable. |
| 05.6 REST/MCP | Public API and MCP cover scheduling/media/notes, not all analytics or reply operations | Use exact agent tool scopes and document unsupported actions and consent before any send. |

## Chunk 06 — Metricool

Official sources: [Metricool source 1](https://metricool.com/pricing/), [Metricool source 2](https://help.metricool.com/your-metrics-in-metricool-full-guide-pcwam), [Metricool source 3](https://help.metricool.com/faqs-about-the-metricool-mcp-1i3w0), [Metricool source 4](https://help.metricool.com/reporting-your-reports-and-analytics-hub-ejidy). Scope: documented operations and named account/role limits only; no paid-account or live-provider proof.

| Operation | What the competitor documents | OmniSocial baseline and acceptance check |
|---|---|---|
| 06.1 Brand identity | One brand groups accounts; publishing support differs for Twitch, GBP and ads | Test brand-bounded routing and access on browser/API. No brand in an API query must not select wrong workspace. |
| 06.2 Planner/Autolists | Time slots, best times and repeating content across author/network | Verify timezone conflict handling and exact account pause; manual guess not account-sourced recommendation. |
| 06.3 Live analytics | Post/channel history, specific format metrics, dated comparison and ads data | Native route and local spreadsheet exports are different. Verify freshness, source, network definitions and coverage after switch. |
| 06.4 Reports and links | Scheduled report, dashboard/public links and brand comparison | Send only by deliberate approval, permission-filter reports and add revocation/expiry for public viewing. |
| 06.5 Inbox and Flows | Comments/messages/reviews, saved replies, automation distinct from MCP | Preserve provider scope; support only safe approved actions with stop/takeover and recorded receipt. |
| 06.6 API/MCP exclusions | Scheduling and analytics supported; Inbox/Autolists/media/Smartlinks or ad management excluded from MCP per docs | Expose only documented tool actions and reject unsupported or unauthorized action without silently falling back. |

## Chunk 07 — Publer

Official sources: [Publer source 1](https://publer.com/plans), [Publer source 2](https://publer.com/docs/posting/create-posts/networks), [Publer source 3](https://publer.com/help/en/article/qtjiw1/), [Publer source 4](https://publer.com/help/en/article/how-to-set-up-a-posting-schedule-cxg8y2). Scope: documented operations and named account/role limits only; no paid-account or live-provider proof.

| Operation | What the competitor documents | OmniSocial baseline and acceptance check |
|---|---|---|
| 07.1 Network differences | FB, IG, X, LinkedIn, Pinterest, YouTube, TikTok, GBP, WordPress, Telegram, Mastodon, Threads, Bluesky via documented API coverage | Check per-format contract; X pay boundaries and FB groups/manual distinct. Catalog is not provider proof. |
| 07.2 Queue/recycling | Bulk, smart slots, recurring and variant/Spintax scheduling | Test explicit recurrence, expiry, duplicate avoidance, correct timezone and deliberate pause. |
| 07.3 Default preset | Per-account signature, watermark and other formatting defaults | Validate final preview/version, originals retained and no cross-brand preset leak. |
| 07.4 RSS and trends | RSS automations, trend discovery and hashtag/competitor insights | Hosted feed routes exist; prove source, account, ingest consent and idempotent draft creation, keep local file import separate. |
| 07.5 Library and insights | Media/permissions, analytics, link-in-bio, best time | Verify every data source and destination; no static schedule passed off as personalized. |
| 07.6 Team and developer | Workspace approvals and API/MCP with plan eligibility | Author and approval scopes conserved; partner paywall noted, no purchase. |

## Chunk 08 — Postiz

Official sources: [Postiz source 1](https://docs.postiz.com/general/platforms/overview), [Postiz source 2](https://docs.postiz.com/general/channels/customers), [Postiz source 3](https://docs.postiz.com/general/automations/auto-post-rss), [Postiz source 4](https://docs.postiz.com/general/introduction). Scope: documented operations and named account/role limits only; no paid-account or live-provider proof.

| Operation | What the competitor documents | OmniSocial baseline and acceptance check |
|---|---|---|
| 08.1 Catalog | Official table includes network/account variants and niche CMS/chat/blog/community outlets; headline counts differ | r205 mounts 37 OmniSocial catalog entries. Match by destination and operation; Skool only manual candidate, no session copying. |
| 08.2 Accounts/groups | Client groups, limited external connection links, channel-level slots and auth errors | Separate client connection from team membership and review; test one-time/expiry/correct brand, explicit revoke. |
| 08.3 Create and review | Per-network thread, delays, preview, editor/tools/clipping, analytics and feedback-only links | Existing parity modules on disk; prove persistent exact fields and never use feedback as owner approval. |
| 08.4 RSS/plugs | Feed drafts by documented route; only selected post comment/repost actions | Native RSS/automations wired; require exact account, explicit allowed action and no replay duplication. |
| 08.5 Developer | CLI, MCP, API, SDK/embeds, webhooks and self-host | Scoped transport proofs, do not adopt license-incompatible source, separate hosted and local capture. |
| 08.6 Media and insights | Library, clip-based drafts and post/channel analytics per network | Observe input→draft, account/post scope and source; no fabricated chart or delivered result. |

## Chunk 09 — Vista Social

Official sources: [Vista Social source 1](https://vistasocial.com/pricing/), [Vista Social source 2](https://support.vistasocial.com/hc/en-us/articles/25311040215195-Which-engagements-does-Vista-Social-support-for-each-network), [Vista Social source 3](https://support.vistasocial.com/hc/en-us/articles/50115412758683-Post-customizations-available-per-network-via-Vista-Social-s-MCP). Scope: documented operations and named account/role limits only; no paid-account or live-provider proof.

| Operation | What the competitor documents | OmniSocial baseline and acceptance check |
|---|---|---|
| 09.1 Publishing and collaboration | Per-network formats, review stages, external approvals, cross-team workspace assignments | Per-role and exact-revision acceptance; do not reduce private client review to published activity. |
| 09.2 Engagement/reputation | Comment, message, review or mentions differ by network, plus listening beyond own pages on some tiers | Per-operation account test; no inferred competitor private data, no raw customer messages in reports. |
| 09.3 Work and advocacy | Projects/tasks attached to posts and reports, employee publishing/sharing boundaries | New cross-feature task ownership only where no existing action owner; cannot turn advocacy sharing into impersonation. |
| 09.4 Ads/Pages and DM flows | Ads and campaign controls, micro-sites, link-in-bio pages and lead automation | No spend/send in QA; form consent, human takeover and actor-bound approval. |
| 09.5 Knowledge and escalation | Scoped AI brand knowledge + sync and human escalation | Show source/last update and require workspace isolation with no automated outbound write on missing evidence. |
| 09.6 Integration and governance | Client connects profiles directly, MCP, SSO, export and white label | Test scoped authorization and optional domain/branding; preserve approved first-party identity. |

## Chunk 10 — FeedHive

Official sources: [FeedHive source 1](https://www.feedhive.com/pricing), [FeedHive source 2](https://www.feedhive.com/features/workflow-builder), [FeedHive source 3](https://docs.feedhive.com/mcp), [FeedHive source 4](https://docs.feedhive.com/questions/which-social-networks-does-feedhive-support). Scope: documented operations and named account/role limits only; no paid-account or live-provider proof.

| Operation | What the competitor documents | OmniSocial baseline and acceptance check |
|---|---|---|
| 10.1 Destinations | IG, FB, LinkedIn, X, TikTok, YouTube, Threads, Pinterest, GBP, Discord; no FB Groups publishing | Confirm provider differences and explicitly manual facilities when no official API/account credentials. |
| 10.2 Planning | Smart queue/slots, templates/variables, text/publishing controls and recurring jobs | Prove versioned post data, no stale authorization and no send if rule only previews. |
| 10.3 Automation | Inbound webhook to scoped actions; outbound events; thresholds based on actual publish | Replays cannot create duplicate drafts or sends. Audit all changes; threshold needs an authorized provider receipt. |
| 10.4 Engagement/reporting | Workspace analytics, supported replies/like/resolve actions; channel capability varies | Local logs are not equivalent to provider action; require status/receipt and separate paid/live restrictions. |
| 10.5 Brand and links | Tracked short links and custom domain, scoped brand/template controls, white label | Verify domain ownership and tenant isolation, custom domains do not affect default links or redirect other clients. |
| 10.6 Public developer surface | CLI, REST and MCP differ from publish-now/byte uploads/workspace management | Document exact supported tools, least privilege, permission revoke and disconnected behavior. |

## Chunk 11 — Shared requirements and acceptance crosswalk

The rows below map actionable requirements to one shared home; references can appear in two rows when one competitor operation crosses a product boundary. All ten research chunks are public evidence only. Keep the original 19 requested destinations and Antigravity's added labels, the logo, Calendar, brand work, WhatsApp, local mode and support. Private account usage requires authorization; no QA sends or spend.

| Shared requirement | Build chunks | Evidence row IDs and blueprint extras | Required outcome |
|---|---|---|---|
| Connections and account ownership | 14 | B01, B13; 02.1, 02.4; 03.1; 05.1; 06.1; 07.1; 08.1–08.2; 09.6; 10.1; X02/X08 | Catalog and connection controls wired, provider status separate; exact owner/role and safe transfer acceptance. |
| Inbox, support and automation | 16–21, 27 | B07, B13; 03.5; 04.5; 05.4; 06.5; 08.4; 09.2, 09.4–09.5; 10.3–10.4; X09 | Must: real test account inbound and permitted receipt, or honest manual action. Product support is not social Inbox. |
| Analytics, reports and audience | 22–23 | B08; 02.6; 03.6; 05.5; 06.3–06.4; 07.4–07.5; 08.6; 09.2; 10.4; X01/X06 | Must: exact account/workspace and sources. Report shares are explicit and scoped. |
| Compose/media and approval | 24, 26 | B04–B06, B09; 02.3–02.4; 03.2–03.4; 04.1–04.4; 05.2–05.3, 05.5; 07.3; 08.3; 09.1; 10.2; X03–X05, X07 | Existing drafts and approved logos protected; verify media rights, variants, revision-bound team/guest actions. |
| Queue, schedule and delivery | 25 | B02–B03, B14; 02.2; 03.2; 04.1; 05.2; 06.2; 07.2; 08.3–08.4; 09.1; 10.2–10.3 | Must: no sends from planning, prevent unverified retry, distinguish receipt/manual handoff. |
| Developer, RSS, growth and site | 27, 30 | B10–B12; 02.5; 03.6; 04.6; 05.6; 06.6; 07.4, 07.6; 08.5–08.6; 09.3–09.6; 10.3, 10.5–10.6; X10 | Wire missing operations without duplicating existing routes. Retiring Buffer Start Page excluded; OmniSocial's own bio/sites are protected. |

**Readiness accounting:** 10/10 documented competitor reviews plus this crosswalk. The 32-chunk plan does not imply the work behind these gates has shipped. Browser-only, local API fixture, hosted service and actual provider receipts are separate evidence. Next: exact runtime baseline before navigation changes.

## Chunk 12 — Verified runtime baseline and contract map

- App-bearing main baseline was `a4b7b44`; current documentation checkpoint `8c7ce2f` retains it. Public GitHub Pages r205 matched six sampled files byte-for-byte: index, app JS, workspace JS, connection JS, service worker and website home. This does not attest Vercel or provider hosting.
- This run: **766/766 local backend tests**, **172/172 strict OpenSpec items** within the **6/6 fast workflow gates**, **13/13 protected assets**, and Carousel production-entry/restore smoke passed against local SQLite, without any provider send or client records. Loopback transports ran with Node environment proxy bypassed for the fixture suite.
- Architecture boundaries: route/state in `index.html`, `app.js`, `workspace.js` and `channel-connect.js`; browser persistence in app localStorage/IndexedDB/OPFS; Node service/API in `backend/src/app.js`; schema v34 in `backend/src/db.js`; outbound delivery and holds in `backend/src/scheduler.js`; API/MCP share authorization in the backend. WhatsApp conversations depend on the optional `whatsapp-tool` companion and an exact hosted workspace mapping. The [frozen navigation/recovery contract](../../FLOW-MAP.md), [workflow registry](../workflows/REGISTRY.md) and [OpenSpec](../../openspec/changes/fix-flow-map-navigation-states/) govern changes.
- No connected backend/provider coverage was inferred. Known scope defects are queued for repair: duplicate Queue Review path, standalone legacy Connections alias, Analytics native refresh scope, and unobserved/live Inbox provider paths. Do not remove legacy compatibility or interpret OAuth registry entries as scheduler dispatch support.

Next: chunk 13, core flow and duplicate wiring. No scheduler or production data change was made in this baseline.

## Chunk 13 — Queue review no longer widens scope

On unchanged main, the Queue header’s duplicate “In review” action showed four rows instead of the one within the selected account, Personal workspace and day. “Review” now has one home in the Queue filters. Reselecting Queue no longer clears the current filters. Calendar layout, existing Calendar shortcut and approved identity are unchanged. This closes the reproduced V-14 control issue, not other route or live-connection work. Local Chromium: scoped review/return at 320, 390 and 1440; Queue history/reload; targeted current workflow gate including OpenSpec and brand assets. r206 is the static browser release candidate. No backend/provider data changed. Next: Accounts/Connections compatibility and state agreement.

### Expanded destination coverage for chunk 14

Separate candidate rows found in the second account-type sweep; do not treat similar labels as equivalent. Mark account catalog, connect/verify, eligible operations and actual receipts independently. Match the union of competitor operations without promising unsupported ones.

| Destination / mode | Evidence | Required treatment |
|---|---|---|
| Facebook personal and Facebook Groups | [Vista profile matrix](https://support.vistasocial.com/hc/en-us/articles/4407222988187-Connecting-your-profiles-to-Vista-Social) | Reminder/manual assisted publishing rather than automated personal/group OAuth delivery. Group already listed; audit the reminder path and personal profile separately. |
| Instagram Personal | [Buffer channel matrix](https://support.buffer.com/en-us/articles/supported-channels-LM3P7Y4zsp) | Notification publishing only; business/creator and standalone OAuth are distinct. |
| Pinterest Personal | [Buffer channel matrix](https://support.buffer.com/en-us/articles/supported-channels-LM3P7Y4zsp) | Publishing boundary distinct from Pinterest Business; don't promise personal analytics. |
| Substack Notes | [Buffer Notes](https://support.buffer.com/en-us/articles/using-substack-with-buffer-lDbUYyIq4R), [Typefully API](https://typefully.com/docs/api) | Notes-only catalog/preview, supported account permissions, no newsletter inference. |
| Skool | [Postiz platform table](https://docs.postiz.com/general/platforms/overview) | Manual-first unless a documented, authorized route exists; no extraction of third-party sessions. |
| Apple App Store and Google Play Store | [Vista review workflows](https://support.vistasocial.com/hc/en-us/articles/4409607635355-Getting-started-with-Review-Management-on-Vista-Social) | Two app listings, review support only unless documented otherwise; never present as feed publishing. |
| TripAdvisor, OpenTable, Trustpilot and Yelp | [Vista profile matrix](https://support.vistasocial.com/hc/en-us/articles/4407222988187-Connecting-your-profiles-to-Vista-Social) and [reply matrix](https://support.vistasocial.com/hc/en-us/articles/15375614227227-Which-networks-can-I-reply-to-reviews-from-within-Vista-Social) | Four review/listing types, separately track official source, view/acknowledge or external reply. No automatic reply implied. |
| Meta Ads, Google Ads and TikTok Ads | [Metricool setup](https://help.metricool.com/getting-started-with-metricool-im4va) | Report access first, exact ads account scopes independent of organic handles. Explicit approval for spend/activity. |
| Vimeo and other specialist provider rows appearing in different surfaces | [Vista MCP customization guide](https://support.vistasocial.com/hc/en-us/articles/50115412758683-Post-customizations-available-per-network-via-Vista-Social-s-MCP) | Reconcile exact onboarding and operation reachability because the connection help table does not list the same set. Never silently exclude or declare connected. |

Safety evidence carried into the next publishing chunk: native connection records use an adapter-specific provider ID but the current main scheduler dispatch path looks for direct/BulkPublish. A native OAuth success must not promise automatic publishing. Ordered delayed thread parts require provider parent IDs and attempt proof; generic standalone sends are not acceptable. Source: `backend/src/channels/oauth-vault.js` and `backend/src/scheduler.js`. Verify in fixtures only until an authorized provider test is available.

## Chunk 14 — Accounts and Connections scope/compatibility

The Accounts nav and overview previously counted any raw connected row (five in the fixture), including expired, disabled, or wrong-workspace records. The shared verified-account predicate now yields two actual eligible records in the fixture; Accounts, onboarding, picker ranking and Direct Connect summary use the same boundary. Verified access is explicitly not automatic publish. The hidden duplicate nav row is removed; existing `#connect` bookmarks and OAuth targets still work as an Accounts subpage. Returning after refresh keeps the exact account, search, category and status rather than opening an unrelated brand. At 320/390/1440 px, synthetic browser tests covered same-handle identity, filters, focus, desktop/mobile routes and owner/viewer controls. No real OAuth, send or external write was attempted. The broader cross-workspace smoke still has a separately observed immediate Queue-reload race; do not claim whole-product coverage. See [all 37 catalog-to-dispatch rows](ACCOUNT-CAPABILITY-BASELINE.md). Next: setup, roles and safety.

## Chunk 15 — Account roles, backup scope and delayed-thread safety

Reproduced a delayed Bluesky reply turning into one standalone outbound attempt in a stub. The worker now records manual recovery without contacting a provider if the reply transport is unsupported, its Nostr root is missing/invalid, the source post is no longer Posted, or its target account/workspace/user changed. A bound Nostr reply still passes the synthetic root-linked test. No production provider call was made. Same-handle credential replacement and uncertain-delivery UI recovery remain distinct work, not silently closed. Auth/team/trust suite passed 22/22. Browser backup tests at 390/1440 confirmed exact Personal draft export/restore, excluded Team draft and credentials, and rejected concurrent overwrite; the local-assignee fixture now expects the approved current label. Full final local backend suite **767/767**; strict OpenSpec **173/173**; browser Pages service worker matched r208. The safety fix is on main, but replacing the hosted backend worker has not been verified. Next: WhatsApp setup and scoped provider readiness.

## Chunk 16 — WhatsApp setup distinguishes service reachability from workspace access

The inbox no longer gives the same Retry action for every failure. If the selected workspace lacks a binding, an owner/admin sees the existing in-page setup path and the server-only binding step; an editor sees who to ask. Temporary downstream errors can retry; access denial exposes no binding details. An empty response means no conversations, not a verified number or message delivery. Stale results after workspace/session switches are discarded; local drafts and companion readiness remain usable, with no automatic test during first entry. Scoped Chromium checked owner/editor/viewer and retry/stale/local against read-only fixtures; base companion reachability checked at 320/390/1440, and backend bridge/preflight/team-note fixtures passed. No real number was connected and no message was sent. Next: inbox refresh and incoming conversation history.

## Chunk 17a–b — Foreground inbox refresh and older messages within a thread

The shared inbox now refreshes while you are viewing a successfully loaded workspace, without sending data or replacing unsent reply/note fields. It avoids overlapping reads, backs off on temporary errors and discards stale selection/workspace/session results. The backend and companion expose bounded older thread pages. “Load older messages” appears when that selected thread has a valid cursor; it preserves the draft, does not duplicate messages and keeps older data when new replies arrive. Previous companions still show their ordinary first page without advertising a history action. Read permissions and cursor scope are checked on the server. Verified 320/390/1440 browser history fixtures, foreground lifecycle fixtures, four real-local two-service role runs, 13 scoped backend checks and 233 companion fixture tests plus package build/typecheck. None are real provider or hosted-companion proof. **Still open within 17:** paging the conversation list itself beyond its first 100 entries; do not count full chunk 17 yet.

## Chunk 17c — Older conversations are no longer capped at the first list page

The inbox now offers “Load older conversations” when its selected workspace and companion return a valid cursor. List pages are independent from per-thread history pages, preserve the open conversation and unsent draft, deduplicate IDs after reordering, and remain present during a foreground refresh. Workspace role, session, installation and signed cursor checks protect every page. Verified 205 synthetic conversations over 100/100/5 records; the browser tests at 320/390/1440 cover list and message histories without outbound requests. Older companions continue to show the first page and do not offer pagination. Historical data and brand lists require the updated hosted backend and companion, not just the browser rollout. This closes functional chunk 17 in local/fixture conditions; Meta delivery, hosted rollout and live Postgres remain launch checks. Next: exact-thread reply and delivery receipts (chunk 18).

## Chunk 18 — Exact WhatsApp reply outcomes and safe draft retention

The operator now sees verified failed, test-only, queued/accepted or delivered outcomes only from the exact selected conversation's matching receipt. A failure, ambiguous result or local/test send leaves the draft intact; a later refresh no longer restores older text over new typing or erases loaded history and team-note drafts. Unconfirmed and conflicting requests keep their retry identity; nothing resends automatically. The app guide now matches the actual takeover rule: a manual reply does not resume paused automation. Chromium synthetic outcomes and real-local two-service fixture tests passed, including 24-hour/template guards, same-thread identity, role denial, stable retry, newer typing, and takeover staying paused. The Compose→Queue handoff remains draft only; no real WhatsApp send or provider receipt was verified. Next: automation rule preview/pause and exact connection binding.

## Chunk 19 — Automation previews and exact-account activation

WhatsApp local mode saves separate Welcome, Keyword, Away, and Follow-up drafts. An operator can pause each draft and preview its result against a fictional event. Nothing sends, schedules, or changes the companion. The hosted WhatsApp editor and rule execution are not replaced by this preview: the connected product still needs real workspace rule management and authorized provider verification. The existing conversation takeover control is separate.

Instagram/Facebook Page Comment-to-DM saves paused by default. Enabling requires an owner/admin to explicitly choose an eligible account in the same workspace; the webhook and worker also check the original connection and current permissions before dispatch. Old or retargeted jobs cannot silently follow a new account. Chromium fixtures covered paused save, role-aware controls, incorrect permission filtering, cancel, enable and pause. WhatsApp browser fixtures covered four previews, isolated pause, reload, conflict and quota recovery, and no network activity. Meta credentials, permissions, deployment, and delivery were not verified.

Follow-up: the [Facebook Page comments contract](https://developers.facebook.com/docs/graph-api/reference/object/comments) uses a different public reply edge than Instagram. Both explicit paths are now covered by signed fixtures, including unchanged private reply payloads; this is contract evidence, not successful live delivery.

### Chunk 19b — Shared workspace rule drafts

Owners and admins can now save and preview the same four draft types from a bound workspace Inbox. New drafts are separate from browser-only drafts. Each save rechecks the exact workspace, companion binding and revision; a stale save does not overwrite newer work, and drafts are not carried to a different companion binding. Editors/viewers cannot manage these drafts. This is a shared preparation flow, not live rule activation: nothing sends or schedules and no checkout or AI automation configuration changes. The next execution-level WhatsApp check must test exact account activation and run outcomes against a designated test deployment, without diverting the live companion's existing checkout or AI hooks.

### Chunk 19c — Carry the WhatsApp destination through signed webhook parsing

The companion parser retains validated account and destination-number IDs from each inbound or status envelope. Missing or malformed fields do not fabricate an account or change legacy routing. This is a prerequisite only, not runtime verification or activation. See the [staged WhatsApp runner spec](../superpowers/plans/2026-12-17-whatsapp-opt-in-runner.md) for the remaining safety gates: identity enforcement, durable deduplication, consent and STOP, checkout/AI precedence, a scoped OFF switch, and safe receipts. The companion build, typecheck, and 238 tests passed locally; no real provider traffic was sent.

## Chunk 20a — Read-only Facebook Page Messenger in Inbox

Open **Inbox → Connected messages → Check workspace connections**, then choose a receiving Page. The local backend checks workspace membership, exact Page connection and provider token identity before using the official read route. It returns bounded conversations and messages, with paging references confined to the requesting user, Page, and conversation. The reader preserves the Manual inbox and WhatsApp paths; it does not read on entry or send. DOM rendering treats message text as text. The [Meta Page Conversations contract](https://developers.facebook.com/docs/graph-api/reference/page/conversations/) and [Conversation Messages contract](https://developers.facebook.com/docs/graph-api/reference/conversation/messages/) define the expected scopes and upstream routes.

Browser fixtures at 320/390/1440 verified same-name threads, paging, literal rendering and stale scope. The actual app signed in to the loopback OmniSocial backend and opened an injected Page conversation/thread at 390/1440. No real Meta API connection or provider delivery was tested. Full chunk remains open: normal Facebook OAuth must capture an eligible Page token, Instagram Login and Instagram via Facebook Login are not wired, there is no connected DM reply, and provider/hosted deployment verification remains separate. The existing Manual inbox privacy gate is unchanged.

### Chunk 19d — Strict, record-only WhatsApp test intake

A companion operator can explicitly enable strict intake with a fixed business account and phone binding. Missing, wrong or mixed destination IDs are rejected before records or automation; a valid signed event is captured without running checkout or AI. The strict test mode is off by default and cannot be retargeted from the dashboard. This is an isolated intake safety gate, not active keyword/away/follow-up delivery.

### Chunk 20b — Manager Page selection and native Instagram identity

Facebook OAuth now asks the signed-in workspace owner/admin to select named Pages, not paste Page IDs. The one-time callback fragment is removed before normal navigation, and the preview does not connect anything. Only the explicit selection can save the Page-specific credential. Messenger permissions are opt-in (normal publishing defaults are unchanged); results still require Meta's grants and a successful Page identity check. The native Instagram Login exchange now understands the documented response envelope, verifies the professional identity and records returned grants instead of assuming requested scopes. This corrects credential setup, not Instagram Inbox support; the two Instagram login variants, native replies and live provider verification remain open.

Found and fixed a cross-screen layout defect during real browser navigation: on narrow screens the header controls covered the centered Search hit target. Search and toolbar controls now occupy separate rows where needed, with every control retained. Chromium navigation at 320/390/768/1440 covers touch, exact search, settings, and Back/Forward; first entry to WhatsApp no longer expects an unsolicited probe. Approved logo and Calendar layout were not changed.

### Chunk 19e — Record opt-outs before strict intake

The explicitly configured, record-only test intake stores literal STOP, UNSUBSCRIBE, and OPT OUT as account-scoped revocations in the companion database before touching the inbox or acknowledging. Exact workspace, installation, business account, number and sender scope protect each record. Retries preserve the first decision, and the strict intake does not reply or run checkout/AI. Legacy Checkout is unchanged. PostgreSQL-compatible migration/reopen fixtures were exercised; no production PostgreSQL, live provider or outgoing automation was verified.

### Chunk 20c — Native Instagram Login reader

The existing Connected messages view can also read an eligible professional Instagram account connected with **Instagram Login**. It checks the stored professional ID against the token before reading and uses the separate Instagram host. Threads reuse the same workspace/connection boundary; latest message details are capped at 20, and there is no older-message continuation or attachment fetching. Tests cover exact scope, malformed/out-of-scope data, and the real app → local server → injected upstream in desktop and mobile Chromium. Meta’s [Instagram Login Conversations guide](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/conversations-api) documents the recent-history limit. Instagram through Facebook Login, connected replies, and production Meta authorization remain open. Existing logo, design-system files, and Calendar remain unchanged.

### Reopened chunk 20 — start and reader recovery (r218)

The second-pass audit reproduced the first connection preflight failure from the approved public app, a Facebook instruction in native Instagram error states, and rejection of a valid 180-character thread ID. The exact Instagram start routes now permit only the existing allowed origins and POST method; unsupported preview routes remain closed. The reader preserves the full validated thread ID and offers mode-specific permission/reconnect instructions. Preflight reproduced red→green, plus 320/390/1440 browser and 390/1440 two-service synthetic verification. The Compare route fixture was narrowed to the actual Compare link, without changing website design. Real OAuth, long-lived refresh, external permissions, and live delivery remain separate tests.
