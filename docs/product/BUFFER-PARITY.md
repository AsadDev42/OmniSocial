# Buffer (`buffer.com`) and `buffer.so` feature parity audit

- **Checked on:** December 14–15, 2026
- **Owner goal:** Track every feature offered by `https://buffer.so/` and Buffer (`https://buffer.com/`) against OmniSocial's current codebase on disk so nothing is missed, with a clear `$0/mo` build plan for local wins and an honest list of features gated on hosted infrastructure or paid APIs.
- **Constraints kept intact:** `$0/mo` starter architecture (no mandatory paid subscriptions), strict CSP (`script-src 'self'; style-src 'self'`), honest local-browser vs. hosted-connection boundaries (`Ready` never means `Published`), Voice & audio kept **on hold** per [FEEDBACK](FEEDBACK.md), and the approved logo and public website layout left untouched.

## 1. Domain check: what `https://buffer.so/` actually is

Direct HTTP checks on December 14, 2026 confirmed that **`https://buffer.so/` does not redirect to Buffer (`https://buffer.com/`)**. They are two separate live products:

| Product | Verified live URLs | What it actually does | Published pricing (verified Dec 2026) |
|---|---|---|---|
| **`buffer.`** (multi-location scheduling) | `https://buffer.so/` (`200 OK`), `https://app.buffer.so/` (`200 OK`) | Appointment and meeting scheduling for multi-location businesses (pharmacies, healthcare clinics, service teams). Live app routes: `/meetings`, `/hubs`, `/hubs/:id`, `/event-types`, `/availability/schedules`, `/availability/calendar-settings`, `/analytics`, `/admin` (`users`, `active`, `pending`, `settings`, `tags`, `groups`, `billing`), `/profile` (`data`, `security`), `/accept-invite/:token`, and public booking route `/book/:eventTypeId`. | **Starter** `$29/mo` (1 location, 3 members, 100 bookings/mo); **Professional** `$79/mo` (5 locations, 15 members, unlimited bookings, Google/Outlook sync, SMS/email reminders, round-robin, virtual consultations, analytics, API); **Enterprise** Custom (unlimited locations/members, advanced RBAC, SLA, on-premise). |
| **Buffer** (social media suite) | `https://buffer.com/` (`200 OK`), `/publish`, `/create`, `/community`, `/insights` (`301` from `/analyze`), `/collaborate`, `/ai-assistant`, `/extensions`, `/pricing`, `https://developers.buffer.com/`, `/resources/retiring-start-page/` (`301` from `/start-page`) | Social media creation, scheduling, comment engagement, analytics, team approvals, browser clipping, GraphQL API, and remote MCP server across 12 social channels. | **Free** `$0` (3 channels, 10 queued posts/channel, 100 ideas, 1 user, 30-day Insights, 5 AI replies/week, 1 saved reply); **Essentials** `$6/channel/mo` (`$5` annual, 1 user, unlimited posts/ideas/threads, 2-year Insights, first comment, channel groups, hashtag manager, custom video covers, custom UTM, reports); **Team** `$12/channel/mo` (`$10` annual, unlimited users, approvals, per-channel permissions, branded reports, higher API quotas). |

*Note on the domain mix-up:* `https://app.buffer.so/` has a misconfigured Open Graph canonical tag pointing to `https://app.buffer.com/`, which makes the two products easy to confuse. Because OmniSocial aims to cover social media management (matching Buffer at `buffer.com`) and all-in-one agency operations like GoHighLevel (which includes appointment booking like `buffer.so`), this document audits **100% of both products**.

---

## 2. Complete Buffer (`buffer.com`) feature parity matrix

Every row below comes from Buffer's live feature comparison (`https://buffer.com/pricing`) and official product pages (`/publish`, `/create`, `/community`, `/insights`, `/collaborate`, `/ai-assistant`, `/extensions`, `developers.buffer.com`), checked directly against OmniSocial's files on disk.

Status labels:
- **Shipped locally:** Works today in the browser without a paid service.
- **Shipped backend:** Implemented in `backend/` (requires running the optional Express + SQLite server).
- **Partial:** Core piece is on disk, with specific gaps listed.
- **Missing:** Not yet built on disk.

### A. Channels (Buffer's 12 vs. OmniSocial's 19)

| Buffer channel | OmniSocial status (disk check) | Disk location & gap | `$0/mo` build plan |
|---|---|---|---|
| Instagram (Posts, Carousels, Reels, Stories) | **Partial** | `app.js:26-36`, `composer-media.js` (native previews, 10-slide carousel, 3×3 grid, Reel video gate locally). Auto-publish via BulkPublish MCP only; direct Meta Graph adapter pending. | Keep local planner at `$0`; add direct Meta Graph adapter (Tier 2, after R2/B2 media staging + Meta App Review). |
| Facebook Pages | **Partial** | `app.js:38-47` (native preview + Queue/Calendar locally; BulkPublish MCP in `scheduler.js`). | Bundle direct Pages API adapter with Meta App Review. |
| LinkedIn (Profile & Page) | **Partial** | `app.js:60-80` (separate Profile and Page previews + variants). Missing PDF document carousel upload. | Add local PDF slide preview + metadata field (`$0`); direct Profile API (`w_member_social`) later (keep personal AI outreach assistant off LinkedIn per repo rules). |
| TikTok | **Partial** | `app.js:93-102` (preview + video Ready gate). Missing privacy/duet/stitch/commercial flags. | Add local TikTok publishing options drawer (`$0`); TikTok Content Posting API later (requires Client Audit for public posting). |
| X (Twitter) | **Partial** | `app.js:104-113` (exact `x-text.js` weighted char counter + caption variant). Missing multi-post thread composer. | Add local thread builder (`$0`). Keep X delivery Manual / BYO User API key (X charges pay-per-use credits per post). |
| Threads | **Partial** | `app.js:115-124` (500-char limit + preview). Missing chained thread builder and direct Threads API. | Add local thread builder (`$0`); add Threads Graph API after Meta review. |
| YouTube Shorts & Video | **Partial** | `app.js:82-91` (video Ready gate + preview). Missing dedicated 100-char Title, Visibility, and Category fields. | Add local YouTube metadata drawer (`$0`); direct `videos.insert` (`100` free uploads/day) after Google OAuth verification. |
| Pinterest | **Partial** | `app.js:126-135` (preview + hint). Missing Board name, Pin Title, and Destination URL fields. | Add local Pinterest metadata drawer (`$0`); Pinterest API later after review. |
| Bluesky | **Shipped locally + backend adapter** | `app.js:203-212`, `backend/src/direct-publishers.js:763` (`publishBluesky` ATProto, tested `15/15`, awaiting `scheduler.js` hookup). | Wire `direct-publishers.js` into `scheduler.js` (`$0`, zero app review). Add local thread builder. |
| Mastodon | **Shipped locally + backend adapter** | `app.js:214-223`, `backend/src/direct-publishers.js:935` (`publishMastodon`, tested `15/15`, awaiting `scheduler.js` hookup). Instance limit hardcoded at 500. | Wire into `scheduler.js` (`$0`) and allow custom per-instance character limit on each Mastodon account. |
| Google Business Profile | **Partial** | `app.js:192-201` (1,500-char limit + preview). Missing Update / Offer / Event post subtype and CTA button fields. | Add local GBP post-type + CTA fields (`$0`); GBP API later after business verification. |
| Substack Notes | **Missing** | Not in OmniSocial's 19 `PLATFORM_DEFS` (OmniSocial also covers 8 channels Buffer lacks: Facebook Group, LinkedIn Page split, Snapchat, WhatsApp Business, Telegram Channel, Discord, Reddit, Tumblr). | Add `Substack Notes` to `PLATFORM_DEFS` with native preview and manual copy/paste workflow (`$0`; Substack has no open posting API). |

### B. Create space (ideation, tags, templates, AI & capture)

| Buffer feature | Buffer tiers | OmniSocial status (disk check) | What exists vs. what is missing | `$0/mo` build plan |
|---|---|---|---|---|
| **Ideas repository** | Free (100), Paid (Unlimited) | **Missing** | Library (`#s-library`) only stores static Prompts, Templates, and Notes (`sm-custom`); Queue holds `draft` posts, not a dedicated Ideas hub. | Build `#ideas` (or Create -> Ideas workspace) stored in `sm-ideas` (`localStorage` + JSON backup + future SQLite table) with text, links, tags, and attached local media. |
| **Kanban Board view + Grid view** | All plans | **Missing** | No Kanban content board exists on disk (Contacts CRM already has a 5-column Kanban pattern in `contacts-crm.js` we can reuse). | Add toggleable **Board view** (`Unassigned / To Do / In Progress / Ready`) with drag/keyboard moves and **Grid view**, plus 1-click **Turn into post** handoff to `#s-composer`. |
| **Reusable Post Tags (250+)** | All plans | **Missing** | Hashtag sets exist (`#tags`) and competitor pillars exist (`competitors.js`), but posts and ideas lack reusable color-coded campaign/pillar tags across Queue, Calendar, and Analytics. | Add `sm-post-tags` (name + muted Graphite/accent swatch) attachable to Ideas and Posts, with filter chips in Ideas, Queue, Calendar, and Analytics. |
| **Unlimited Drafts** | All plans | **Shipped locally + backend** | Unlimited local drafts (`status: "draft"`), auto-saved `sm-composer-draft-v2`, and server SQLite drafts in `backend/src/app.js`. | Keep synced; add Ideas -> Draft conversion link. |
| **Content Templates** | All plans | **Shipped locally** | 6 starter `TEMPLATES` (`app.js:239-245`) + unlimited custom `template` items in `#s-library` (`index.html:583`) + 1-click `useTemplate` in Composer. | Expand starter template categories (case study, tutorial, launch, poll, thread, offer) and surface template picker inside Ideas as well as Composer. |
| **Saved Snippets & Hashtag Manager** | Essentials+ (Hashtag Manager) | **Partial** | `#s-library` saves custom Hashtag sets, Prompts, and Caption templates; Composer shows `#tag-suggest` chips (`app.js:5535`) that append to First Comment. Missing snippet insertion into main caption and searchable hashtag groups inside Composer. | Add a compact **Snippets & Hashtag Manager** drawer inside `#s-composer` (search groups, insert into main caption or first comment, save current tags as a set in 1 click). |
| **AI Assistant (Ideas, Rewrite, Shorten, Expand, Tone, Repurpose)** | All plans | **Partial** | `campaigns-ai.js` already ships a `$0` BYO LLM bridge (Ollama local, Groq Free, Cloudflare Workers AI, Gemini Free with PII warning), but it is only wired to AI DM flows, not Compose or Ideas. | Expose an **AI Writing Helper** panel inside `#s-composer` and Ideas using the exact same BYO `$0` provider config: *Generate ideas*, *Rewrite*, *Shorten for X/Bluesky*, *Expand for LinkedIn*, *Change tone*, and *Tailor per selected channel* (with deterministic local templates when offline). |
| **Browser Extension / Quick Web Clipper** | All plans | **Missing** | No extension or bookmarklet exists on disk. | Ship a zero-install **`$0` Quick Capture Bookmarklet** (drag button in Library/Ideas to bookmarks bar; opens `index.html#ideas?clip_title=...&clip_url=...&clip_quote=...`) plus an optional open-source Manifest V3 Chrome/Edge extension in `tools/`. |
| **RSS / Content Feeds Importer** | Create space | **Missing** | No feed reader exists (only a YouTube RSS connector note in `competitors.js`). | Add a **Content Feeds (RSS/Atom)** panel inside Ideas: paste any blog, Substack, or YouTube channel RSS URL (parsed via lightweight backend proxy when connected, or OPML/XML paste locally) with 1-click **Save as Idea** or **Draft post**. |
| **Media Library & External Importers (Canva, Unsplash, Giphy, Drive, Dropbox, OneDrive)** | All plans | **Partial** | `composer-media.js` ships 100 MB local IndexedDB/OPFS storage, 10-slide Carousel, Saved Media Library (`sm-media-library`), and HTTPS link library (`sm-media`). Missing Unsplash, Giphy, Canva, Google Drive/Photos, Dropbox, and OneDrive pickers. | Add optional BYO free API key pickers for **Unsplash** (50 req/hr free) and **Giphy** (free beta key) plus clean link-paste import from Drive/Dropbox/Canva; keep hosted OAuth pickers in the hosted phase. |

### C. Publish (composer, queue, schedules, calendar & platform controls)

| Buffer feature | Buffer tiers | OmniSocial status (disk check) | What exists vs. what is missing | `$0/mo` build plan |
|---|---|---|---|---|
| **Visual Queue & Reordering** | All plans | **Shipped locally + backend** | Queue filters, search, drag-and-drop reorder (`reorderPost`), step move (`movePost`), and bulk actions (`bulkStatus`, `bulkCopy`, `bulkDelete`). | Keep intact; add Tag and Channel Group filters. |
| **Per-channel Posting Schedules** | All plans | **Partial** | Library has global daily `#slot-times` (`sm-queue-slots`, up to 24 times) and Composer has `#queue-slot-btn` (`app.js:7543-7583`). Missing per-channel, per-day-of-week schedules and per-channel default timezones. | Upgrade `sm-queue-slots` to support an optional per-channel weekday grid (Mon–Sun slots + channel timezone) while keeping the existing global slots as the fallback default. |
| **Pause Queue, Shuffle Queue, Move to Top** | All plans | **Missing** | Only step-by-step `Move up/down` and manual drag exist. | Add per-channel **Pause Queue** toggle (with clear paused banner), **Shuffle Queue** (randomizes unpinned future posts across open slots), and **Move to top** action in Queue's `...` menu. |
| **Visual Content Calendar** | All plans | **Shipped locally + backend** | Month and Week views, workspace filter, click-day-to-create (`calDay`), drag-to-reschedule personal posts, media/carousel badges. Missing Day view, Tag/Group filter, and streak markers. | Add Tag + Channel Group filters, a compact Day agenda toggle, and weekly streak goal badges on Calendar. |
| **Instagram 3×3 Visual Grid Preview** | Publish preview | **Shipped locally** | `composer-media.js` renders a live 3×3 square feed grid across Composer, Queue, and Calendar. | Keep synced; add drag-to-rearrange order inside the 3×3 grid. |
| **Tailored per-channel Composer** | All plans | **Partial** | Wave 2 added dynamic 19-platform caption inputs (`#p-variant-x`, `#p-variant-li`, `#p-variant-li-page`, `#p-variants-extra` in `app.js:352-421`). Missing tabbed/side-by-side per-channel cards with separate first comments and platform-specific fields. | Add a **Tailor per channel** tab bar above the caption box when cross-posting so each selected channel shows its own caption, character bar, first comment, and platform fields without leaving Composer. |
| **First Comment Scheduling** | Essentials+ | **Shipped locally + backend partial** | `#p-comment` with live character limit (`app.js:5105`), `#tag-suggest` insertion, `copyManualComment`, and `platformSpecific._firstComment` forwarded to BulkPublish (`backend/src/scheduler.js:635`). Missing per-channel first comment override and direct Meta/LinkedIn native adapter delivery. | Allow per-channel first comment in the tailored composer (`$0`); wire into native IG/FB/LinkedIn adapters when hosted. |
| **Alt Text per image / carousel slide (+ AI Alt Text)** | All plans | **Missing** | `composer-media.js` stores slides and thumbnails (`MAX_BYTES = 100 MB`, up to 10 slides) but has no user-editable alt-text field per image/slide. | Add an `altText` input on every single image and carousel slide card (persisted in `sm-posts` + IndexedDB metadata, copied in manual export, passed to Bluesky/Mastodon/IG/LinkedIn adapters) plus optional BYO LLM alt-text draft. |
| **Custom Video Covers / Thumbnails** | Essentials+ | **Missing** | `composer-media.js` captures an automatic poster thumbnail for preview only. | Add a **Choose video cover** control (scrub video timeline -> capture `<canvas>` frame at current timestamp, or upload custom JPG/PNG cover stored alongside the asset in IndexedDB/OPFS). |
| **Threaded Posts (X, Threads, Bluesky, Mastodon)** | Free (1), Paid (Unlimited) | **Missing** | Composer supports one caption per post, not multi-item chains. | Add an **Add thread post (`+`)** list when X, Threads, Bluesky, or Mastodon is selected (per-item char counter, reorder/delete, thread preview, stored as `threadItems[]`; wire directly into `publishBluesky` and `publishMastodon` reply-chaining at `$0`). |
| **Platform-Specific Publishing Fields** | All plans (varies by channel) | **Missing** | Only `post_type` (`post/reel/story/carousel/video/text`) exists. Missing IG collaborator/location/user tags, LinkedIn PDF carousel upload + title, Pinterest board + title + URL, YouTube title + visibility + category, GBP Update/Offer/Event + CTA, TikTok privacy/duet/stitch/commercial flags. | Add a collapsible **Platform options** drawer in Composer that shows only the active platform's fields (`post.platformMeta`), preserved in drafts, queue review, copy-paste checklist, and future API payloads. |
| **Duplicate Post ("Share Again") & Evergreen Repeat** | All plans (Duplicate) | **Shipped locally + backend** | `dupPost` (`app.js:2225`), `recyclePost` / `#p-recycle` (7/14/30-day repeat), and `backend/src/repeat-drafts.js`. OmniSocial already goes beyond Buffer with built-in repeating drafts. | Add a 1-click **Repost with slight remix** shortcut on posted items and Analytics top-performing posts. |
| **Channel Groups** | Essentials+ | **Missing** | Accounts are selected individually via `#p-account` and `#cross-chips`. | Add `sm-channel-groups` (create named sets like *Brand Core*, *Video*, *Client A*) with 1-click group pills in Composer, Queue, Calendar, and Analytics. |
| **Link Shortening (`buff.ly` / Bitly)** | All plans | **Missing** | No short-link generator exists. | Add optional BYO shortener settings (Bitly free tier / Dub.co free / self-hosted Shlink or a `$0` Cloudflare Worker shortener) + clean **Shorten link** button next to `Add UTM`. |
| **Custom UTM Parameters** | Essentials+ | **Partial** | `addUtm()` (`app.js:5119-5145`) appends `utm_source`, `utm_medium`, `utm_campaign` via 3 prompts. Missing saved default UTM presets per channel or workspace. | Add saved **Default UTM presets** in Library/Channel settings (auto-filled `utm_source={platform}`, `utm_medium=social`, editable `utm_campaign`) with a 1-click toggle in Composer. |
| **Reminder Notifications (Web & Mobile)** | All plans | **Partial** | Browser notifications (`enableNotifications`), live header Notifications popover (`shell-chrome.js`), and installable PWA (`sw.js`). No native iOS/Android push reminders. | Add scheduled browser reminder alerts for manual-publish formats (Stories, X, FB Groups) while app/PWA is open; add optional `$0` Web Push (`web-push` VAPID) when hosted. |
| **Direct Auto-Publishing across networks** | All plans | **Partial (Hosted / API-gated)** | `backend/src/direct-publishers.js` has Bluesky, Mastodon, Telegram, Discord ready for `scheduler.js` wiring; BulkPublish MCP covers 15 slugs if key is supplied (uncertified). | Wire Tier-1 `$0` open protocols first; pursue Tier-2 app reviews (Meta IG/FB, YouTube, TikTok, LinkedIn, Pinterest, Threads, GBP) on hosted staging; keep FB Groups and X honestly Manual / BYO-Key. |

### D. Streaks & posting habits (`buffer.com` Home / Streaks)

| Buffer feature | Buffer tiers | OmniSocial status (disk check) | What exists vs. what is missing | `$0/mo` build plan |
|---|---|---|---|---|
| **Weekly Posting Goals** | All plans | **Missing** | No goal targets exist on disk. | Add `sm-posting-goals` (weekly target per channel or workspace total, e.g., 3 posts/week) configurable from Overview and Calendar. |
| **Posting Streaks (`On track / At risk / Grown`)** | All plans | **Missing** | No streak calculation or UI exists. | Compute consecutive weeks hitting target from `sm-posts` (`posted` and confirmed scheduled weeks), show a compact **Posting Streak** Bento card on `#s-dashboard` and Calendar with Sun/Mon week-start choice. |
| **Pause Streak (up to 4 weeks)** | All plans (Beta) | **Missing** | Not implemented. | Add a **Pause streak** toggle (1–4 weeks) stored in `sm-posting-goals` so vacations do not reset progress. |

### E. Community / Engagement (`buffer.com/community`)

| Buffer feature | Buffer tiers | OmniSocial status (disk check) | What exists vs. what is missing | `$0/mo` build plan |
|---|---|---|---|---|
| **Cross-platform Comment & Review Inbox** | All plans | **Partial (Hosted / API-gated)** | Shared WhatsApp Inbox (`whatsapp-inbox.js` + `backend/src/whatsapp-inbox.js` + `whatsapp-tool`) and local Manual Inbox inside `#s-outreach` exist. Live social comment/GBP review sync across IG/FB/LI/TikTok/YT/Threads/Bluesky/Mastodon/X is not wired yet. | Unify WhatsApp and Manual Social Inbox under a cleaner cross-channel triage view locally; ship `$0` Bluesky/Mastodon/YouTube comment polling first on hosted backend, followed by Meta/LinkedIn/GBP review-gated APIs. |
| **Filters & Sorting (Unanswered, Newest, Oldest, Resolved)** | All plans | **Partial** | WhatsApp Inbox ships `Unread / Mine / Unassigned / Resolved` + search; Manual Inbox has status/account filters but lacks `Unanswered` and `Oldest first` sorting. | Add `Unanswered`, `Oldest first`, `Newest first`, and `Dismissed` filters to Manual Social Inbox to match WhatsApp Inbox. |
| **Comment Score (0–100: Response Rate, Speed, Consistency)** | All plans | **Missing** | No response-habit score exists. | Calculate a transparent `0–100` **Comment Score** from local WhatsApp + Manual Inbox timestamps and reply states (showing exact formula and `—` when no conversations exist). |
| **Turn Comment into Post** | All plans | **Missing** | No direct handoff from Inbox messages to Composer. | Add a 1-click **Turn into post** button on every WhatsApp and Manual Inbox thread that opens `#s-composer` with the anonymized question/prompt pre-loaded as a draft. |
| **Saved Replies** | Free (1), Paid (Unlimited) | **Shipped locally (WhatsApp) / Partial (Social Inbox)** | Editable unlimited Saved Replies live in `whatsapp-inbox.js`; Manual Social Inbox does not share them yet. | Share the same editable Saved Replies library across both WhatsApp Inbox and Manual Social Inbox (`$0`, unlimited). |
| **AI Reply Suggestions** | Free (5/wk), Paid (Unlimited) | **Partial** | `campaigns-ai.js` has BYO `$0` LLM + draft-first safety gates, not yet connected to Inbox reply inputs. | Add a **Draft reply with AI** button inside WhatsApp and Manual Inbox that always runs opt-out/escalation checks first and never auto-sends. |
| **Comment Insights** | All plans (Buffer: "Coming soon") | **Missing** | Not implemented. | Add a lightweight local **Recurring Questions & Topics** card in Inbox/Analytics summarizing frequent keywords/tags from logged threads (optional BYO LLM summary). |

### F. Insights / Analytics (`buffer.com/insights`)

| Buffer feature | Buffer tiers | OmniSocial status (disk check) | What exists vs. what is missing | `$0/mo` build plan |
|---|---|---|---|---|
| **Multi-channel & Single-channel Overview + History** | Free (30d), Paid (2yr) | **Shipped locally + backend partial** | `#s-analytics` has totals strip, per-account cards with sparklines, 60-point follower chart, sortable table, range filters (`7d/30d/90d/All`), and backend `/api/analytics/refresh` when connected. | Keep intact; preserve unlimited local history (`$0`) without Buffer's 30-day free cutoff. |
| **Takeaways (actionable next moves)** | All plans | **Missing** | `competitors.js` already ships the Improvement Playbook, but `#s-analytics` does not yet surface automated Takeaways cards. | Add 3 data-backed **Takeaways** cards in `#s-analytics` computed from real `sm-stats`, `sm-posts`, and `post_results`: *Best posting window*, *Posting frequency vs. goal*, and *Top format/tag to repost* (showing honest `—` when data is insufficient). |
| **Custom Analytics & Tag / Post Breakdown** | Essentials+ | **Partial** | `editPostResult` logs per-post `reach/saves/clicks`, but `#s-analytics` shows account-level snapshots only. | Add **Top Posts**, **By Format**, and **By Tag** tabs inside `#s-analytics` powered by logged `post_results` and `sm-post-tags`. |
| **Export Reports — CSV Bundle, Branded PDF, Markdown** | Essentials+ (Reports), Team (Branded PDF) | **Partial** | `exportAnalyticsCSV()` (`app.js:4647`) exports a single CSV. Missing Branded PDF report, Markdown report, and 3-file CSV bundle (`summary`, `posts`, `timeseries`). | Ship 3 `$0` client-side exports in `#s-analytics`: **Branded PDF report** (clean print-stylesheet report sheet with workspace title, optional local logo upload, date range, and up to 6 chosen columns via `window.print()`), **Copy/Download Markdown**, and **Full CSV export** (`summary` + `posts` + `timeseries`). |
| **Live Insights API Sync** | All plans (live data) | **Partial (Hosted / API-gated)** | Backend refresh endpoint exists (`app.js:4675`), requires hosted provider OAuth + Insights scopes. | Wire free open metrics first (Bluesky, Mastodon, YouTube Data API v3), then Meta IG/FB Insights and LinkedIn/TikTok analytics post-review. |

### G. Collaboration, approvals & account security (`buffer.com/collaborate`)

| Buffer feature | Buffer tiers | OmniSocial status (disk check) | What exists vs. what is missing | `$0/mo` build plan |
|---|---|---|---|---|
| **Multi-user Teams & Roles** | Free/Essentials (1), Team (Unlimited) | **Shipped backend + local assignees** | `#s-team` + `backend/src/connect-team.js` (`owner`, `admin`, `editor`, `viewer`, invites, audit log) + local assignees in browser mode. | Keep unlimited `$0` self-hosted/local team seats; add optional per-channel permission overrides (`Full access` vs. `Needs approval`) in `workspace_members`. |
| **Approval Workflows** | Team | **Shipped backend + partial local** | Backend enforces `editor` -> `review` -> owner/admin `decideTeamReview` (`approve` / `changes` with note) + external no-login client review links (`/api/share/:token`). Local mode lacks a focused Approvals queue tab. | Add a dedicated **Needs approval** filter tab + local client-review preview/export in Queue so solo/small teams can run approvals even before deploying the backend. |
| **Inline Draft Notes & Feedback Threads** | All plans | **Partial** | Post review notes (100-char `changes` note), external share comments (`/api/share/:token/comment`), and WhatsApp whisper notes exist; no multi-message internal thread attached to every draft/idea. | Add an **Internal Notes** thread drawer on Ideas and Posts (`post.notes[]` locally, `post_comments` table on backend) that never publishes externally. |
| **Two-Factor Authentication (2FA / TOTP)** | All plans | **Missing** | `backend/src/auth.js` handles scrypt passwords, email verification, and password resets, not TOTP 2FA. | Add standard RFC 6238 TOTP 2FA (`node:crypto` HMAC-SHA1, zero paid SMS cost, QR SVG + one-time recovery codes) to `backend/src/auth.js` and Settings. |

### H. Start Page / Link-in-Bio, API, MCP & Integrations

| Buffer feature | Buffer tiers | OmniSocial status (disk check) | What exists vs. what is missing | `$0/mo` build plan |
|---|---|---|---|---|
| **Start Page / Link-in-Bio + Shop Grid** | Buffer is **retiring Start Page** (no new pages Nov 2026; wind-down early 2027) | **Shipped locally (OmniSocial ahead)** | `#sites` (`sites-funnels.js`) builds mobile Link in Bio pages synced to `sm-bio` + recent posts + lead capture into `#contacts` + version rollback + standalone HTML export. | Add a **Shop Grid** block inside `#sites` linking post thumbnails directly to product/offer URLs, plus optional `$0` Cloudflare Pages publishing. |
| **MCP Server (Claude, ChatGPT, Cursor, Perplexity, Raycast)** | All plans (`mcp.buffer.com/mcp`) | **Shipped backend (local stdio)** | `backend/mcp-server.js` already ships 14 JSON-RPC 2.0 MCP tools over stdio for SQLite. Missing remote HTTP transport and in-app 1-click setup panel. | Add a Streamable HTTP `/mcp` route on the Express backend + an in-app **AI Agents & MCP Setup** card with copyable config snippets (zero extra cost). |
| **Public API & API Keys** | All plans (5 keys; 150–1,500 req/15m) | **Partial** | Full JWT REST API in `backend/src/app.js`; missing self-serve Personal API Keys (`omni_...` hashed tokens) and documented OpenAPI spec. | Add hashed Personal API Keys in `backend/src/app.js` + rate limits + an OpenAPI JSON endpoint (`$0`). |
| **Automation Webhooks (Zapier, Make, n8n, IFTTT, WordPress)** | All plans | **Missing (Hosted / webhook-gated)** | No outgoing webhooks or incoming post-creation webhook tokens yet. | Ship signed outgoing webhooks (`post.created`, `post.ready`, `post.published`, `lead.captured`) and an incoming webhook endpoint so self-hosted **n8n** (`$0`), Make, Zapier, IFTTT, and WordPress connect directly. |
| **Native Mobile Apps (iOS / Android)** | All plans | **Partial** | Installable offline-first PWA (`manifest.webmanifest`, `sw.js`, responsive mobile nav). No native App Store / Play Store app or OS Share Sheet yet. | Add Web Share Target (`share_target` in `manifest.webmanifest`) so Android PWA receives shared links/text straight into Ideas/Composer at `$0`. |

---

## 3. Complete `https://buffer.so/` feature parity matrix (multi-location scheduling)

Because the owner explicitly cited `https://buffer.so/` and GoHighLevel (OmniSocial's direct suite benchmark) includes appointment calendars, every feature verified on `buffer.so` and `app.buffer.so` is tracked below.

| `buffer.so` feature (verified on live site/app) | `buffer.so` tier | OmniSocial status (disk check) | `$0/mo` build plan (OmniSocial Bookings / Calendar module) |
|---|---|---|---|
| **Multi-location / Hub directory** (`/hubs`, `/hubs/:id`) | Starter (1), Pro (5), Enterprise (Unlimited) | **Missing** | Add local `sm-booking-hubs` (location name, address/timezone, active toggle, assigned staff) inside a new **Bookings** tab or under `#sites` + `#contacts`. |
| **Event Types / Appointment Services** (`/event-types`) | All tiers | **Missing** | Add `sm-event-types` (title, duration, pre/post buffer minutes, in-person vs. virtual mode, linked hub, custom intake questions). |
| **Availability Schedules & Working Hours** (`/availability/schedules`) | All tiers | **Missing** | Weekly Mon–Sun availability windows per hub/staff member + date overrides/blackout dates stored locally (`sm-availability`). |
| **Public Booking Page & Smart Slot Finder** (`/book/:eventTypeId`) | All tiers | **Missing** | Add a **Booking Calendar block** inside `#sites` (Sites & Funnels): renders an interactive date + available-slot picker across locations, exports cleanly in standalone HTML, and logs bookings directly into `#contacts` CRM. |
| **Meetings Dashboard & Status Management** (`/meetings`) | All tiers | **Missing** | Unified Appointments list (Upcoming, Completed, Cancelled, No-show) linked to `#contacts` records with 1-click reschedule/cancel notes. |
| **Round-Robin Team Distribution** | Professional (`$79/mo`)+ | **Missing** | Deterministic round-robin assignment across eligible staff/locations (local preview immediately; atomic slot-locking requires hosted SQLite/D1 backend). |
| **Virtual Consultations (Video Links)** | Professional (`$79/mo`)+ | **Missing** | Auto-generate `$0` Jitsi Meet room URLs (`https://meet.jit.si/...`) or attach user-supplied Google Meet / Zoom / Teams links per event type. |
| **External Calendar Sync (Google Calendar & Outlook)** | Starter (basic), Pro (advanced 2-way) | **Missing (Hosted OAuth-gated)** | **Local `$0` win now:** generate and download standard RFC 5545 `.ics` calendar invites on every booking. **Hosted later:** two-way Google Calendar API + Microsoft Graph free/busy OAuth sync. |
| **Smart Notifications (Email & SMS Reminders)** | Starter (email), Pro (email + SMS) | **Missing (Hosted / Provider-gated)** | Generate 1-click WhatsApp/email reminder drafts locally; when hosted, send booking reminders through OmniSocial's existing WhatsApp Cloud API bridge (free inside 24h CSW or owner-approved templates) and optional Resend/SMTP email. Flag SMS honestly as paid carrier-metered (not `$0`). |
| **Booking Analytics & Reporting** (`/analytics`) | Professional (`$79/mo`)+ | **Missing** | Local Bookings KPI strip (Today's appointments, Active locations, Virtual sessions, Completion vs. no-show rate, CSV export) derived directly from `sm-bookings`. |
| **Admin Roles, Invites, Tags, Groups & Custom Branding** (`/admin/*`) | Pro / Enterprise | **Partial** | Workspace roles, active/pending invites, and audit log already exist in `#s-team`; custom site branding exists in `#sites`. Add location-scoped staff assignments and booking tags when Bookings ships. |

---

## 4. Immediate `$0/mo` local wins (build order to close every local gap)

These slices run 100% locally in the browser (plus optional local Express/SQLite backend) at `$0/mo`, respect strict CSP, and close every non-API-gated gap from Buffer (`buffer.com`) and `buffer.so`:

1. **Wave B1 — Create Space: Ideas Kanban Board + Reusable Tags + Quick Capture Bookmarklet**
   - New **Ideas** workspace (`Unassigned / To Do / In Progress / Ready` Kanban + Grid view), color-coded `sm-post-tags` shared across Ideas/Queue/Calendar/Analytics, and a drag-to-bookmarks-bar **Quick Clipper Bookmarklet** (+ PWA `share_target` for Android).
2. **Wave B2 — Posting Streaks, Weekly Goals & Per-Channel Posting Schedules**
   - Overview Bento **Posting Streak** card (`On track / At risk / Grown`, Sun/Mon week start, 1–4 week Pause Streak), per-channel weekday posting schedule grids, plus **Pause Queue**, **Shuffle Queue**, and **Move to top** controls in Queue.
3. **Wave B3 — Composer Power Parity (Alt Text, Video Covers, Threads, Channel Groups, Platform Options & AI Writing Helper)**
   - Per-image/per-slide **Alt Text**, `<canvas>` frame-picker **Custom Video Cover**, **Multi-post Thread Composer** (X, Threads, Bluesky, Mastodon), **Channel Groups** (`sm-channel-groups`), **Tailor per channel** tabs with per-channel first comments, collapsible **Platform options** drawer (IG/LI PDF/Pinterest/YouTube/GBP/TikTok + Substack Notes added to `PLATFORM_DEFS`), saved **Default UTM Presets**, searchable **Snippets & Hashtag Manager**, and wiring `campaigns-ai.js`'s existing `$0` BYO LLM client directly into Compose and Ideas.
4. **Wave B4 — Analytics Reports, Takeaways & Community Engagement Boosters**
   - Automated **Takeaways** cards, **Top Posts / By Format / By Tag** views, **Branded PDF** (print layout with custom title/logo/columns) + **Markdown** + **3-file CSV** exports, **Comment Score (0–100)**, 1-click **Turn comment into post**, shared **Saved Replies** + **AI Reply Suggestions** across WhatsApp & Manual Inbox, and **RSS/Atom Feed -> Idea Importer**.
5. **Wave B5 — Multi-Location Bookings Lite (`buffer.so` + GoHighLevel Calendar Parity)**
   - Locations/Hubs, Event Types (in-person + `$0` Jitsi/BYO virtual links), Availability Schedules, round-robin assignment, `.ics` invite download, Bookings Analytics, and an embeddable **Booking Calendar block** inside `#sites` feeding straight into `#contacts`.
6. **Wave B6 — Backend Security, Team Polish & Open-Protocol Sync**
   - Wire already-tested `backend/src/direct-publishers.js` (Bluesky, Mastodon, Telegram, Discord — including thread chaining and alt text) into `scheduler.js`, add internal **Draft Note Threads**, RFC 6238 **TOTP 2FA** (`backend/src/auth.js`), Personal **API Keys**, signed **Webhooks** (n8n/Make/Zapier/WordPress), and Streamable HTTP `/mcp`.

---

## 5. Honest list of hosted / API-gated features (cannot run locally at `$0`)

Per OmniSocial's truthfulness rule, these features require public HTTPS hosting, platform app reviews, external OAuth tokens, or carrier/API billing and will never be faked as working in local-only mode:

- **Direct auto-publishing to review-gated networks:** Instagram, Facebook Pages, YouTube, TikTok (requires TikTok Client Audit for public posting), LinkedIn Company Pages (requires legal entity vetting), Pinterest, Threads, and Google Business Profile. *(Bluesky, Mastodon, Telegram, and Discord work at `$0` without app review once hosted.)*
- **Paid / retired social APIs:** X (Twitter) charges pay-per-use credits per post/read (keep Manual / BYO User Key); Facebook Groups publishing API was permanently retired in Graph API v19+ (keep Manual only); Substack has no public publishing API.
- **Live cross-network Community inbox & Insights sync:** Pulling live comments, DMs, Google Business reviews, and 2-year historical Insights metrics from Meta, YouTube, TikTok, LinkedIn, Threads, Pinterest, and GBP requires hosted webhooks and approved OAuth scopes.
- **Third-party cloud pickers & hosted automation bridges:** Native OAuth pickers for Canva, Google Drive/Photos, Dropbox, and OneDrive; hosted Zapier/Make/IFTTT apps; and native iOS/Android App Store binaries with OS push notifications.
- **Live two-way calendar sync & SMS booking reminders (`buffer.so`):** Two-way Google Calendar / Outlook free-busy locking requires hosted OAuth + public database locking; transactional SMS reminders require paid carrier credits (Twilio/Vonage); transactional email reminders require an email sender (e.g., Resend free tier or BYO SMTP) once hosted.

---

## 6. Verified primary sources

- `https://buffer.so/` and `https://app.buffer.so/` — verified live (`200 OK`, Dec 14, 2026): multi-location scheduling feature list, routes, and Starter/Professional/Enterprise plans.
- `https://buffer.com/` and `https://buffer.com/pricing` — verified live (`200 OK`, Dec 14, 2026): complete Free, Essentials, and Team feature comparison across Content creation, Publishing, Community, Analytics, Collaboration, Integrations, API, and Support.
- `https://buffer.com/publish`, `https://buffer.com/create`, `https://buffer.com/community`, `https://buffer.com/insights` (`301` from `/analyze`), `https://buffer.com/collaborate`, `https://buffer.com/ai-assistant`, `https://buffer.com/extensions` — verified live (`200 OK`, Dec 14, 2026).
- `https://buffer.com/resources/retiring-start-page/` (`301` from `https://buffer.com/start-page`) — verified Start Page retirement announcement.
- `https://developers.buffer.com/` — verified live (`200 OK`, Dec 14, 2026): GraphQL API (`https://api.buffer.com`) and remote MCP server (`https://mcp.buffer.com/mcp`).

## December 16 follow-up: browser capture and content feeds

The initial gap table above is dated baseline evidence, not the current release verdict. Local RSS/Atom **file import** is now available from Library Ideas and can open one reviewed article in a Personal draft; connected RSS feeds, refresh, folders, and OPML are still missing. The manually generated **Webpage draft link** lets someone review a supplied public URL and start an empty Personal draft, without an extension, system Share sheet, active-tab scanning, or automatic Queue writes. Browser extension and native sharing parity remain open. See [tested scopes](QA-SOCIAL-PLANNER-PARITY.md) and [RSS evidence](QA-OFFLINE-FEED-DRAFT.md).
