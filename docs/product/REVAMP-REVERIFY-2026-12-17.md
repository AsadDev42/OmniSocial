# OmniSocial revamp: re-verification and execution plan

**Baseline:** published main commit `2b3926b97e0c60c85ebe04f9fd0a3f8c79394411` (r217). This is a second pass on the 32-chunk [blueprint](OMNISOCIAL-BLUEPRINT.md), [competitor register](COMPETITOR-OPERATIONS.md), [account capability map](ACCOUNT-CAPABILITY-BASELINE.md) and [core flow map](../../FLOW-MAP.md). Unmerged development and synthetic providers are not live capabilities.

**Design lock:** keep the exact approved logo, design system, fonts, tokens and component language across both the app and marketing website. Layouts, screens and navigation may be rebuilt. Preserve Calendar behavior and existing links/actions until their replacements pass regression. Fixing spacing or colors alone is not the revamp.

## Product flow before visual design

```mermaid
flowchart LR
  Web["Public website / Help"] --> Entry["Open workspace or local planner"]
  Entry --> Onboarding["Sign in and onboarding"]
  Onboarding --> Accounts["Accounts: connect exact account and verify permission"]
  Accounts --> Capability{"Which operations are verified?"}
  Capability -->|Plan only| Compose["Compose, preview and save draft"]
  Capability -->|Publishing allowed| Compose
  Compose --> Review["Team / guest review at the same post revision"]
  Review --> Queue["Queue and Calendar: account, workspace, timezone"]
  Queue --> Delivery{"Exact provider outcome?"}
  Delivery -->|Accepted| Measure["Analytics: source, account, period"]
  Delivery -->|Unknown or not connected| Recovery["Hold; review outcome or use manual path"]
  Capability -->|DM or comment access| Inbox["One Inbox with explicit source and scope"]
  Inbox --> Human["Read, page history, assign and reply when allowed"]
  Inbox --> Automation["Rule drafts, pause and human takeover"]
  Accounts --> Help["Private Support: status, replies, reopen"]
  Inbox --> Help
  Recovery --> Help
  Measure --> Help
```

There is one action home for each job, with links back to it elsewhere. A listed account does not mean connected; a connected account does not imply each publish, DM, review, moderation or analytics operation. The proposed sidebar separates daily work (Dashboard, Compose, Queue/Calendar, Inbox, Analytics), growth tools, and workspace controls (Accounts, Team, Settings, Help & Support). Build the flows and support ownership first; redesign their presentation after that gate.

## What is verified, what is not

- 13 public sitemap pages plus 12 selected static assets matched the bytes of published r217. This covers availability and identity of the static build, not provider or hosted backend state.
- 01–10 are documented competitor research units. They are not ten feature-complete integrations.
- 11 is the requirements crosswalk. Every operation needs its own evidence and acceptance check; missing rows in this re-audit reopen documentation.
- 12–18 are seven scoped foundation/flow units. Record the actual branch each test exercises; a local fixture success cannot close a live provider branch.
- 19 and 20 are partial. None of the in-progress reply journal or linked-Instagram work outside this published revision counts as shipped.
- 21–32 remain open for this revamp. Existing code in these areas is not a claim that the chunk acceptance criteria passed.

## Account-operation gaps newly verified on r217

| Priority / chunk | Finding | Completion evidence |
|---|---|---|
| P0 · 20 | Published browser origin passes Facebook OAuth preflight, but separate-server preflights for both native Instagram Login and Instagram via Facebook Login return 404. Seeded-credential Inbox tests missed the full new-user entry path. | Approved origin → OAuth start → authorized callback → exact professional connection → read; tests cover closed permissions and exclude other origins. No live callback passed via fake authorization. |
| P0 · 20 | Native Instagram stores bounded short-lived authorization, not a verified long-lived refresh chain. “Connect once” is not yet met for that mode. | Official exchange/refresh, actual expiry, invalidation, workspace isolation, recovery and authorized provider verification. |
| P1 · 20 | Instagram errors can tell the person to reconnect a Facebook Page; UI truncates otherwise valid opaque thread IDs above 160 characters. | Correct CTA for each exact mode, full opaque identity preserved through read and refresh, same-name and long-ID regressions pass. |
| P0 · 19–20 | WhatsApp draft previews and record-only opt-out capture are not live automation; FB/IG readers are not a unified live reply product. | Exact binding, consent, stop and takeover rules, scoped receipts and correct live-test states; preserve manual path and do not send automatically in QA. |
| P0 · 22 | Analytics has local/manual records and provider plumbing, but no end-to-end proof for each live account or report. | Distinct accounts in two workspaces, attach real source/time, reconcile account/post/provider data and exports; no zero invented for missing metrics. |
| P0 · 27 | Help/FAQ exists; a private ticket workflow is not verified. | Submit once, receive reference after save, operator gets only the needed access, reply/reopen and visibility work under a second account. |
| P1 · 30 | Public multipage site resolves, but that does not prove the page structure, content, design or every claim is right. | Visitor reaches the right job in three clicks at desktop and mobile, real screenshots from the revised app, current claims, sitemap, accessibility and performance pass. |

## Fresh competitor deltas: Postiz, Vista Social, FeedHive

These are the changed or overly broad rows from slots 08–10; the catalog crosswalk remains the network-by-operation inventory. Sources describe products, not tested sessions or guaranteed access.

| Competitor | Meaningful detailed differences to keep in scope |
|---|---|
| Postiz | The [platform rules table](https://docs.postiz.com/general/platforms/overview) separates native auth modes, credential/bot paths, and browser-assisted Skool. The table and headline count differ; match the named destination rows, not a total. Add TikTok upload-to-device versus direct publish (different field semantics), Instagram trial reels/audio restrictions by login mode, LinkedIn image-to-PDF carousel and text-only comments, Pinterest video cover/board, per-subreddit title/flair, mandatory native YouTube metadata, canonical blog URL and native WordPress fields to format-specific tests. [Hosted MCP](https://postiz.com/mcp) and [pricing](https://postiz.com/pricing) document its hosted/agent and API/CLI paths, not the same access as self-host. Treat [Postiz source license](https://github.com/gitroomhq/postiz-app/blob/main/LICENSE) as a review gate; use public workflows as inspiration, do not copy code into this MIT project without license review. |
| Vista Social | The [official account table](https://support.vistasocial.com/hc/en-us/articles/4407222988187-Connecting-your-profiles-to-Vista-Social) lists account type and operation separately: Facebook Groups/personal and Instagram personal are reminder-only, App Store/Play Store are paid review-only, and review sites need reputation-specific operations. The [engagement matrix](https://support.vistasocial.com/hc/en-us/articles/25311040215195-Which-engagements-does-Vista-Social-support-for-each-network) shows LinkedIn comments are not LinkedIn DMs, and X messages require X Chat. Add quoted/native sync, labels, macros, a note separate from sending, review exports and separate Meta conversation routing checks. Its [MCP tool inventory](https://support.vistasocial.com/hc/en-us/articles/46525029430299-Vista-Social-s-Available-MCP-Tools) documents 141 tools today; task, macro, network and role operations need explicit rows, not a promise to copy their tool count. Keep plan and [automation trigger/action restrictions](https://support.vistasocial.com/hc/en-us/articles/45316376080667-Inbox-Automation-Triggers-Actions-by-Network) separate. |
| FeedHive | [Supported publishing networks](https://docs.feedhive.com/questions/which-social-networks-does-feedhive-support) are ten families; [shared comment inbox](https://docs.feedhive.com/analytics-and-inbox/social-inbox) is narrower: Instagram, Facebook, Threads, X with own app, LinkedIn Pages and YouTube. Add snooze/resume and explicit Reply & next versus Skip, keyboard flows, account-specific actions, and teammate/outdated conversation conflict as defined by the [inbox API](https://docs.feedhive.com/rest-api/inbox/endpoints). [Plan rules](https://docs.feedhive.com/questions/feedhive-plans-and-pricing) distinguish all-plan Inbox from Brand+ team/API/CLI/MCP, and a trial is not a permanent free plan. [MCP](https://docs.feedhive.com/mcp) includes labels, assets, templates, variables, slots, links, inbox and scoped workflow tools; generation uses credits. Add such actions independently, and distinguish inbound [workflow node execution](https://docs.feedhive.com/workflows/introduction) from outbound [webhook events](https://docs.feedhive.com/webhooks/reference) and post-condition thresholds. |

## Execution sequence after the re-verification gate

1. Correct any verified earlier regression, then close open WhatsApp and Meta Inbox flows (16–20). No generic connected/sent labels and no live-provider claim without a designated test connection. Unmerged work can be tested but does not count.
2. Build per-operation missing work in 21–27: connected comments/reviews, exact provider analytics and reporting, composer/media formats, scheduler recovery, team/client review, private Help & Support and partner integrations. Each chunk names the actual entry, role, data source, persisted result, error/empty states and fallback.
3. Do the real rebuild in 28–30: purpose-driven navigation, all app tab interiors and the multi-page website. Reuse the existing system and approved logo. No visual mockups of nonexistent features or unsupported competitor claims.
4. Gate 31–32 on independent product journeys, separate technical tests, sequential QA, approvals, comparison and backup/rollback evidence. Report released static code, local/fixture proof and real provider acceptance separately. Do not count historical 40-review work as a fresh pass.

## Fresh competitor deltas: Buffer, Typefully, Later

| Competitor | What was missed, stale, or too general in the previous crosswalk |
|---|---|
| Buffer | [Community DMs](https://support.buffer.com/en-us/articles/replying-to-direct-messages-dms-in-buffer-community-zzlkQXnDw9) are a staged single-member-org beta for Facebook Pages and Instagram professionals; add quoted replies, reactions, edited/unsent/unread updates, timer, reconnect and native-app fallback. Do not infer DMs are available to all teams or to the [MCP surface](https://developers.buffer.com/guides/integrations/mcp.html). [GraphQL](https://developers.buffer.com/guides/introduction.html) is not generic REST: add per-actor allowed actions, timestamped optional post metrics, exact organization assets/pick/upload/status, template tools and shared quotas. Add [role differences](https://support.buffer.com/en-us/articles/understanding-roles-in-your-buffer-organization-7hfOl6J4fz), per-user [Saved Views](https://support.buffer.com/en-us/articles/saving-custom-views-in-buffer-jj7CgOQF7f), and web [Board beta](https://support.buffer.com/en-us/articles/using-board-view-in-publish-xm45YDFTDM). [Guest mode](https://support.buffer.com/en-us/articles/trying-buffer-without-an-account-guest-mode-OqAelsSVYu) retains local drafts/attachments with defined caps and inert planned dates, then imports without binding the previously chosen network. Preserve exact-account confirmation and dedupe when building an Omni handoff. [Shared snippets](https://support.buffer.com/en-us/articles/using-snippets-and-hashtags-in-buffer-kusRDsVgD8) are separately scoped and paid in Buffer. Do not infer aggregate insights for all post types from the channel table. |
| Typefully | [Current REST contract](https://typefully.com/docs/api) includes Substack and distinguishes planned, scheduled and published events; planned time is not a send. Keep exact social-set permissions and independent publish capability; make signed webhook handling idempotent. The [changelog](https://typefully.com/changelog) separates X mixed attachments/articles, format-specific poll options, a Substack Note from a newsletter, and OAuth to a custom Bluesky PDS. Attachment limits differ across releases; add validated boundary tests instead of applying the highest value everywhere. [Draft sharing](https://support.typefully.com/en/articles/8717356-share-your-drafts-get-comments) and [team collaboration](https://support.typefully.com/en/articles/8717333-collaborating-in-teams) add comment access, private scratchpad, editor collision lock, one-time invites, and account-set transfer behavior. Preserve live schedules across transfers only when the new owner/plan permits, and make applying or undoing AI feedback alter both caption and comment state together. [Analytics](https://support.typefully.com/en/articles/8718148-analytics-page-metrics) is X-specific with native/scheduled history and CSV, not a cross-network claim. |
| Later | [Approval help](https://help.later.com/en/articles/14718209) documents that already-scheduled pending content can go out depending on author restrictions; preserve Omni’s stronger exact-revision gate instead of copying that behavior. Guest links expire, and Story/mobile limitations matter. [Inbox](https://help.later.com/en/articles/14676545) is a plan-gated desktop beta; nested moderation, refresh and local unread behavior are distinct. [AI Teammate](https://help.later.com/en/articles/15308481) is an internal beta tied to the active Access Group and explicit changes; it cannot read/reply to DMs or replace a public/MCP contract. Exact platform guides resolve gaps: [YouTube Shorts](https://help.later.com/en/articles/14679105) desktop/iOS, no Android, long-form, thumbnail or analytics/inbox; [LinkedIn](https://help.later.com/en/articles/14681089) profiles and Pages with format-specific mobile media, no PDF-carousel/poll parity. [Release notes](https://help.later.com/en/articles/14975681) split native Instagram login, linked-Page-dependent tools, Trial Reels, TikTok resizing and Scale-only Meta ad reporting (not ad creation). [Collect](https://help.later.com/en/articles/14686465) verifies provenance and asks permission before reposting; help and plan summaries disagree on entitlement, so keep it qualified. [Bio signup](https://help.later.com/en/articles/14679873) splits CSV or Mailchimp and introduces unsubscribe/export rules. Canva is a named integration, not a public Later API. |

## Release recheck log

| Area | Current proof | Still not certified |
|---|---|---|
| Architecture and identity | Clean committed checkout: 780/780 Node backend tests; 188/188 strict OpenSpec; 6/6 workflow gates; 13 approved brand assets matched. Public raw bytes match the live revision. | A separately hosted API, worker and the actual provider configuration; code or fixture checks do not prove them. |
| Navigation, Accounts and data safety | Queue 9 scope cases + 2 history cases; 3 Accounts configurations, 20 workspace/first-run configurations and 15 Calendar→Queue→Compose cases. Exact-scope backup and Team Queue at 390/1440 passed with a synthetic verified channel. Mobile Search/Back/Forward and narrow layout retested; Inbox navigation exercised five widths, both themes. | Same-handle credential replacement, uncertain-delivery operator recovery, live OAuth, hosted delivery and any irreversibly destructive operation on real data. |
| WhatsApp (16–19) | 247/247 companion suite; independent 60 companion/9 API subset and seven browser scripts for setup, scope, paging, receipt/draft handling and shared/local rules. Eight two-service browser scenarios passed. | Real bound WhatsApp number, signed actual inbound, provider delivery/read status, hosted PostgreSQL and live automation. The old Pages URL and same-origin Pages API are not a backend. |
| Connected messages (20) | Facebook Page and native Instagram Login fixture-backed reader in real browser → loopback server at 390/1440. Separate UI fixtures cover 320/390/1440. The exact native Instagram CORS and UI recovery/thread-ID defects above reproduced independently. | Instagram with Facebook Login, connected replies, live read/app review, unread/search/assignment and one combined WhatsApp/Meta workflow. No live provider proof. |
| Public website | Public 13/13 sitemap routes and 12 sampled static assets byte-identical. Metadata checks for 13 source routes; Platforms and Launch Guides at four widths and both themes. Compare test had an ambiguous action selector; the actual link to Compare, correct canonical and Platforms handoff passed after narrowing the retest to that destination. | Do not mark website redesign done: the marketing directory still shows a 19-destination core view while the product registry has 37 entries with different operational proof. The public explanation and parity comparisons must represent capability per operation; search coverage, substantive redesign and private support intake still need their own checks. |

## Per-chunk disposition

“Scoped” means the cited source or fixture passed at its stated level, not launch acceptance. Every capability with a known gap stays visible here even when its chunk has useful work on main.

| Chunk | Current verdict on r217 | Next unproven condition |
|---|---|---|
| 01 Buffer | Official docs rechecked | Apply new DMs beta, roles, views and GraphQL/MCP rows; verify parity per actor. |
| 02 Typefully | Official docs rechecked | Exact planned vs scheduled transitions and per-social-set rules. |
| 03 Later | Official docs rechecked | Mobile format differences, UGC rights, approval and limited Inbox entitlements. |
| 04 Planable | Official docs rechecked | Approval/annotation surfaced in the right role, exact account format and tool entitlements. |
| 05 Pallyy | Official docs rechecked | Social-set scopes, exact account types, channel-specific Inbox and API coverage. |
| 06 Metricool | Official docs rechecked | Free/MCP vs licensed API boundaries, Brand and per-network analytics. |
| 07 Publer | Official docs rechecked | Personal reminders versus real delivery, workspace access and tool scope. |
| 08 Postiz | Official docs rechecked | Per-format/action evidence, account variant and license/credential boundaries. |
| 09 Vista Social | Official docs rechecked | Types of engagements, reputation, labels/macros/notes and exact assistant actions. |
| 10 FeedHive | Official docs rechecked | Workflow triggers, teammate conflicts, entitlement and per-network actions. |
| 11 Requirements merge | Research crosswalk rechecked | Apply deltas as acceptance rows; no claim of competitor parity. |
| 12 Architecture baseline | Scoped | 25 sampled assets matched, gates passed; hosted runtime remains unverified. |
| 13 Core wiring | Scoped | Queue exact filters and normal handoffs pass; full launch journey not closed. |
| 14 Accounts and navigation | Scoped | Local and loopback exact account/return passed; first-time Instagram hosting path is reopened. |
| 15 Safety and recovery | Scoped | Real worker delivery, same-handle token replacement and uncertain delivery recovery. |
| 16 WhatsApp setup | Scoped fixture | Verify exact real number, workspace and official provider binding. |
| 17 WhatsApp inbox | Scoped fixture | Verify a real inbound message and exact thread after hosted deployment. |
| 18 WhatsApp replies | Scoped fixture | Authorized live test receipt and alert behavior when delivery is uncertain. |
| 19 WhatsApp automation | Partial | Real rule runner, approved test deployment and independently verified consent/takeover/receipt. |
| 20 Connected DMs | Partial; defects reproduced | Instagram OAuth CORS and refresh, safe exact Inbox UI, native mode selection, sends and actual provider. |
| 21 Comments/reviews | Partial | Native Instagram owned-post comments verified locally; default-off server capability. Live provider consent, other networks, moderation and replies remain open. Manual/YouTube unchanged. |
| 22 Live analytics | Partial | Workspace/account parity between refresh, results and exports; real metric source. |
| 23 Reports and growth | Open | Per-network cross-account reports, dated comparator evidence, missing vs zero, read-only ads. |
| 24 Compose and media | Open | Each native format through draft/reopen/approval/transport with exact attachments. |
| 25 Scheduler and recovery | Open | Ordered thread delivery, lease/receipt/recovery, role checks and no automatic resend. |
| 26 Team/client approval | Open | Optional invitation, scoped sharing and informed guest approval, including stale and revoked links. |
| 27 Support and parity | Open | Private Support intake→status→staff reply→reopen plus exact integration gap tests. |
| 28 Navigation redesign | Open | Flow-first sidebar and action inventory using existing design system and routes. |
| 29 App redesign | Open | Each tab deliberately rebuilt around verified work, shared components and protected functionality. |
| 30 Website redesign | Open | Real multi-page proof and correct per-account abilities; design and usability checked separately. |
| 31 Product/technical QA | Open | Ordered QA types and 40-review program; no old count passed off as new acceptance. |
| 32 Launch | Open | Hosted runtime and owner-approved provider checks, public version, recovery/rollback and handover. |

## Fresh competitor deltas: Planable, Pallyy, Metricool, Publer

| Competitor | Verified change to the requirement matrix |
|---|---|
| Planable | [Channel and operation table](https://help.planable.io/hc/en-us/articles/21715422567708-Social-media-platforms-supported): Facebook Pages, LinkedIn personal/company, Instagram Business/Creator, X, Google Business, YouTube, TikTok Personal/Business, Pinterest Business and Threads. Its Analytics add-on leaves X/GBP separate from aggregate reports. Social Inbox add-on distinguishes Facebook/Instagram DMs from comments, TikTok Business comments and platform-specific reply media. Listening covers other networks regardless of whether a posting account is connected. [Approval workflows](https://help.planable.io/hc/en-us/articles/21715462785180-Approvals-and-Approval-Workflows) have None, Optional, Required and ordered multi-level, with exact client visibility and version-bound approval needed on our side. [Planable MCP](https://help.planable.io/hc/en-us/articles/27538577098780-How-to-connect-Planable-MCP-to-your-AI-tools) documents active workspace tools for post lifecycle, analytics, comments/DMs, campaigns, custom views and files; explicit permission and attachment-rule proof, not a claim all accounts can use all tools. [Pricing/support](https://help.planable.io/hc/en-us/articles/21715370520092-Questions-on-pricing) keeps support chat, trial and add-ons separate. |
| Pallyy | [Social Sets API](https://pallyy.com/docs/api/social-sets) separates LinkedIn Personal/Page and account type from the social-set scope; sets are read-only through the API. [Inbox matrix](https://pallyy.com/help/manage-comments-and-messages) covers Instagram DMs/mentions/Story replies, Facebook Page Messenger/comments/reviews, LinkedIn Page comments, TikTok comments and GBP reviews; no X or YouTube Inbox. [Connection help](https://pallyy.com/help/connect-your-social-accounts) says its Instagram native-login route differs for Inbox/analytics; do not transfer that claim to OmniSocial or the provider generally. [Scoped MCP tools](https://pallyy.com/docs/api/mcp/tools) are post sets, consent, media import readiness, calendar notes and Pinterest boards, not broad moderation. [Client approval](https://pallyy.com/help/approvals) distinguishes internal-only notes from no-login external approval and history; verify version ties and expiry ourselves. |
| Metricool | [Free vs paid and API](https://help.metricool.com/plans-add-ons-and-api-access-explained-xux1u): one free Brand, publishing/history caps and free MCP; LinkedIn/X and externally downloadable or advanced tools have separate entitlements, and the paid API is not the MCP. [Brand rules](https://help.metricool.com/whats-a-brand-in-metricool-and-how-does-it-work-5l78b) constrain a profile per network and LinkedIn to personal **or** Page within a Brand. [Network limitations](https://help.metricool.com/api-limitations-per-social-network-n7zlr) separate direct vs manual, formats, scoped analytics and no competitor-owned GBP metrics. [MCP scope](https://help.metricool.com/faqs-about-the-metricool-mcp-1i3w0) excludes Inbox, autolists, Drive/Canva files and Ads/SmartLinks management. [Inbox](https://help.metricool.com/inbox-manager-how-to-manage-messages-and-comments-from-metricool-s9zze) is shared by Brand and has no automatic reply/template path; private-message access differs per network. |
| Publer | [Networks](https://publer.com/help/en/article/npoun1/) and [Meta account guide](https://publer.com/help/en/article/5dgqgl/) separate plan-gated X and semi-automated personal Facebook from Page/eligible direct paths. [Official REST API](https://publer.com/docs/) documents account/post paths and specific networks, not automatic capability across every account type. [MCP setup](https://publer.com/help/en/article/14orlq0/) ties eligibility to the source key and workspace; preserve explicit draft/publish distinction, selection gates and account-level receipt rather than a blanket parity flag. |

Additional account splits from [Publer's UI support](https://publer.com/help/en/article/npoun1/) versus [API accounts](https://publer.com/docs/api-reference/accounts): Facebook Location is not an ordinary Page, Telegram Group is not a Channel, and Pinterest Personal/Business require separate readiness decisions. Track these as candidates with explicit permissions and operations instead of inflating the existing 37-entry catalog or treating a shared network name as parity.

### After the audit: first repair

r218 addresses the audit's three narrow, reproducible issues: cross-origin Instagram OAuth start preflight, exact long thread identity, and provider-specific recovery text. It also updates the Compare test to distinguish competitor comparison from the pricing link. These repairs do not establish a live OAuth/refresh flow, connected send path, new design, or feature parity.

Other workflow acceptance additions: [Planable client approvals](https://help.planable.io/hc/en-us/articles/22581435847324-How-to-get-client-approval-for-content-in-Planable) keep internal drafts/notes out of a client’s queue and separate paid ad comments flowing from an Ads connection. [Pallyy role and account connection updates](https://pallyy.com/changelog) distinguish Editor publish/approve/delete, Collaborator and Viewer by Social Set, and protect already-published client-visible versions. [Metricool Flows](https://help.metricool.com/flows-limits-restrictions-and-permissions-ebmsi) has platform-specific permissions (Instagram, TikTok, X) and conditional timing; its [Instagram connection matrix](https://help.metricool.com/access-to-instagram-from-metricool-connection-types-and-differences-kcsrb) separates linked-Page analytics/paid data from standalone Inbox. Do not generalize any documented reply-window extension to other account modes. Publer’s [operational MCP](https://publer.com/help/en/article/14orlq0/) is distinct from a documentation-search endpoint, and [media sources](https://publer.com/help/en/article/1pffqka/) need separate verification per import. [Repeat restrictions](https://publer.com/help/en/article/fl5zt4/) differ by network and workspace versus account; changing captions is not permission to bypass provider rules.

### Connected Inbox follow-through

r219 keeps conversation-list pagination independent from the open thread. Before the fix, loading more conversations while a thread was still loading could leave the thread on “Loading messages…” indefinitely. An existing conversation can also be opened while the next list page loads. Refreshing the full list, switching account/workspace, or leaving Inbox still invalidates the prior thread. Playwright covers both timings at 320, 390, and 1440 pixels against controlled fixtures; the signed-in browser-to-local-API checks cover Facebook Page and native Instagram reads. This is a read-only fix; chunk 20 is still partial, with real provider verification and connected replies outstanding. Branding, CSS and website layout are unchanged.

The next chunk-20 backend slice adds a default-off Facebook Page Messenger reply endpoint and migration 36 for duplicate protection. Test attempts use local HTTP with an injected provider fixture. No browser send control, hosted service enablement, real recipient delivery or Instagram/WhatsApp replies are claimed.

r220 adds the connected Inbox reply form for Facebook Pages on explicitly configured servers. Read-only remains the default, including on GitHub Pages without a separately configured backend. The browser → local HTTP server → synthetic Messenger path checks explicit text, receipt vs delivery, and retained text after uncertain dispatch. No live Meta send or delivery was attempted. Chunk 20 remains partial.

r221 adds exact account selection after Facebook authorizes Instagram Business/Creator connections. A manager selects only the listed professional accounts, and the server verifies each selected Page token against both the Page and its linked Instagram ID before saving. Issuer/workspace and expired or replaced selections are rejected. The existing Facebook Page chooser and native Instagram Login are unchanged. Browser verification uses a fictional consent screen and a real local backend; live Meta consent, token refresh, linked-account Inbox/analytics and public hosting of the backend remain unverified. Chunk 19 remains partial.

Native Instagram Login's signed-in manager flow now checks [Meta's long-lived token extension](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/business-login#long-lived) after first verifying the short token. It verifies the extended token identifies the same professional and app-scoped account, retains actual scopes and expiry, and does not overwrite a changed connection. If extension is unavailable, the verified short expiry remains visible. This is provider-fixture evidence only: automatic token refresh, real consent and hosted verification remain outstanding. Public client links do not change.

r222 sends the completed native Instagram Login popup back to the authorized Connections screen rather than a raw server response. Native reconnect now targets the exact existing connection and does not request new permissions silently. The browser fixture checks both first connection and same-row reconnect using the real endpoints, rather than relying on the callback text.

r222 also adds read-only Inbox access for a separately authorized Facebook-linked professional Instagram account. It verifies the Page and Instagram account together, checks the selected conversation's participants, and shows up to 20 recent text messages. Existing authorizations without the extra provider scope must reconnect explicitly. Like native Instagram Login, this mode does not offer a reply or claim historical requests are complete. See [linked Inbox provider contract and evidence](../superpowers/plans/2026-12-17-linked-instagram-inbox.md).


r223 adds a read-only Comments view to the existing connected Inbox. One authorized native Instagram account can open its own verified post and read top-level comments, page on request and return to the same post. This server capability defaults off, and default manager starts do not request Manage Comments unless selected. Existing explicit scope configuration and reconnect grants are preserved. Manual comments, YouTube and Facebook-linked Instagram keep their separate roles. No real Meta account or customer data was used; no connected replies, moderation, broader reviews or launch claim.

r224 repairs workspace Analytics in chunk 22. The browser now uses the selected workspace for both the channel summary and the sync request, discards late data after switching, and leaves the Personal source separate. Hosted-origin preflights are limited to the exact Analytics endpoints. The local provider fixture records the selected team's snapshot without changing Personal, and rejects an actor or channel that changes while reading provider data; an empty response is not a successful sync. Real hosted analytics and broader provider coverage still need verification.
