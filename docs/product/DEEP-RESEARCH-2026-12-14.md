# OmniSocial Deep Research & 2026 Free-Tier Production Architecture Report

> **Post-Wave-1 status note (Dec 14–15, 2026):** This report records the pre-Wave-1 baseline (`sw.js` `omnisocial-v41-r47`); baseline items including `whatsapp-tool` `v21.0` default, `405` on companion `POST /reply`/`/takeover`, the `1.5 MB` local media cap, and disabled `forExport` forms have since been addressed on disk in Wave 1 — see [PROGRESS.md](PROGRESS.md) for current implemented vs. Wave-2 verification status.

- **Date:** December 14, 2026
- **Branch / Baseline Audited:** `redesign/studio-system` (post shell-chrome + 5-module workspace build; `sw.js` `omnisocial-v41-r47`; 50/50 backend contract tests & 200/200 `whatsapp-tool` tests passing locally)
- **Methodology:** `research-arindam200` (breadth-first query decomposition, staged gap-fill exploration, authoritative primary-source verification, and query-traceable citation compilation), independently fact-checked against OmniSocial's codebase on disk and live 2026 vendor documentation.
- **Owner Rules Enforced Throughout:**
  1. **Zero mandatory paid subscriptions ($0/mo starter architecture)** — credit-card KYC gates and commercial ToS disqualifiers are flagged explicitly.
  2. **Honest local vs. hosted boundaries** — local `localStorage` records, sandboxes, and `Ready` status are never presented as live provider connections, published posts, or delivered customer replies.
  3. **Voice & audio remain ON HOLD** per owner decision ([FEEDBACK.md](FEEDBACK.md)) — zero voice/phone agent providers, subscriptions, or implementation in current sprints.
  4. **Approved logo & public marketing website (`website/*`) remain untouched** as a side effect of workspace development.
  5. **Strict CSP (`script-src 'self'; style-src 'self'`)** and **explicit owner approval** before any spend, billable messaging, or outbound customer automation (and owner assistant rule keeping automated LinkedIn assistant actions off while preserving LinkedIn in OmniSocial's 19-platform product scope).

---

## 1. Executive Summary & Strategic Positioning

### The 2026 Market Wedge

Across all six benchmarked competitors (**GoHighLevel, Metricool, Buffer, Sprout Social, Later, and ManyChat**), the 2026 market has aggressively tightened free tiers and paywalled inbox, multi-channel publishing, and DM automation behind recurring per-seat, per-channel, or active-contact pricing:

| Competitor | 2026 Free Tier Reality | Paid Entry & Key Paywall Gates (Primary Vendor Sources) |
|---|---|---|
| **GoHighLevel** *(Direct Suite Benchmark)* | **None** (paid trial only) | **Starter $97/mo** (3 sub-accounts), **Unlimited $297/mo**, **Founder Plan** (formerly Agency Pro / SaaS Mode) **$497/mo** + metered wallet fees for SMS, calls, email, AI, and WhatsApp. |
| **Metricool** | **$0/mo** — 1 brand, 20 posts/mo, 30-day history, 5 locked competitors; **excludes LinkedIn, X, and SmartLinks** | **Starter** from ~$20–$25/mo; **Advanced** from ~$53–$67/mo (unlocks approval workflows, team roles, and higher brand/competitor limits). |
| **Buffer** | **$0/mo** — max 3 channels, 10 queued posts/channel, 1 user, 30-day basic analytics, unlimited AI Assistant | **Essentials** $6/channel/mo ($5 annual); **Team** $12/channel/mo ($10 annual, unlocks approvals and team roles). Costs scale linearly with channel count. |
| **Sprout Social** | **None** (30-day trial) | Per-seat: **Essentials** $79/mo annual ($99 monthly, 5 profiles, **no Smart Inbox**); **Standard** $199/$249 (unlocks Smart Inbox); **Professional** $299/$399 (Competitor Reports, Approvals, Asset Library); **Advanced** $399/$499 (automation, spike alerts, helpdesk sync). |
| **Later** | Limited / 14-day trial on paid plans | **Starter** $25/mo ($18.75 annual: 1 social set/8 profiles, 30 posts/profile, 1 user); **Growth** $50/mo ($37.50 annual: 2 sets, 180 posts/profile, 2 users, **unlocks Social Inbox & Approvals**); **Scale** $110/mo ($82.50 annual). |
| **ManyChat** | **$0/mo** — tightened to **25 Active Contacts/mo** + ManyChat branding, 2 channels, 1 user | Active-Contacts billing: **Essential** $17/mo ($14 annual, 250 contacts); **Pro** $39/mo ($29 annual, 2,500 contacts — **unlocks WhatsApp, built-in AI, SMS/Email** + Meta wallet fees); **Business** $99/$69 (7,500); **Advanced** $199/$139 (25,000). |
| **OmniSocial** *(Current Repo)* | **$0/mo Local-First + $0/mo Starter Hosted Blueprint** — 19 platform targets, native previews, 10-slide Carousel, CRM, Funnels, Shared WhatsApp gateway, Competitor Intel, AI DM sandbox | **Structural Moat:** Zero subscription wall across planning, local CRM, funnels, and open-protocol publishing; **Current Reality:** Local workspace is feature-rich and CSP-hardened, while hosted persistence, real OAuth publishing, and live WhatsApp reply/takeover bridging remain the primary gaps to daily SaaS parity. |

### Bottom-Line Strategic Verdict

1. **Do not compete by cloning paid enterprise bloat.** OmniSocial wins by being the only **$0/mo local-first + free-tier hosted** workspace unifying 19-platform planning, CRM, Sites/Funnels, Shared WhatsApp, and draft-first AI DMs without a $97–$399/mo paywall.
2. **Close the 3 high-urgency disk defects BEFORE shipping hosted mode:**
   - Bump `whatsapp-tool`'s pinned `WHATSAPP_GRAPH_VERSION` off `"v21.0"` (**expires January 21, 2027 — 38 days away!**).
   - Bridge `POST /conversations/:id/reply` and `POST /conversations/:id/takeover` in `whatsapp-tool`'s `omni-inbox.routes.ts` (currently returns `405 Method Not Allowed` for non-`GET`, breaking live sends from `backend/src/whatsapp-inbox.js`).
   - Replace the 1.5 MB `localStorage` media ceiling (`composer-media.js:7`) with **IndexedDB + OPFS** and add `blob:` + `https:` to `index.html:7` `img-src`/`media-src` CSP.
3. **Adopt a two-speed publishing roadmap:** Ship **4 zero-audit, $0 direct APIs immediately** (Bluesky ATProto, Mastodon, Telegram Bot API, Discord Webhooks), pair Meta IG/FB Pages & YouTube with R2/B2 media staging, and **honestly keep Facebook Groups (API permanently removed in Graph v19+) and X (Free tier retired -> $0.015–$0.200 pay-per-use credits)** in Manual / BYO-Key mode.

---

## 2. Verification Audit Log (Disk & Live-Source Cross-Check)

Every research claim was audited directly against OmniSocial's repository files and live 2026 primary documentation. Key findings that tighten or correct initial assumptions:

| Audit Item | Initial Claim / Assumption | Verified On-Disk / 2026 Primary Reality | Action Impact |
|---|---|---|---|
| **Meta Graph API version in `whatsapp-tool`** | Assumed companion was ready for staging Cloud API | `whatsapp-tool/apps/api/src/config/env.ts:108` defaults `WHATSAPP_GRAPH_VERSION` to `"v21.0"`. Meta Graph API v21.0 launched Oct 2, 2024 and **expires Jan 21, 2027** (38 days from Dec 14, 2026). | **P0 Urgent:** Upgrade default to active `v26.0`/`v27.0` and validate webhook/message payloads before staging. |
| **Shared WhatsApp reply & takeover bridge** | `backend/src/whatsapp-inbox.js` tests pass (50/50), implying live companion write readiness | `backend/src/whatsapp-inbox.js:151-208` calls `POST /internal/omni-inbox/conversations/:id/reply` and saves `human_takeover` only in `backend` SQLite. On disk, `whatsapp-tool/apps/api/src/inbox/omni-inbox.routes.ts:36-39` **rejects all non-`GET` methods with `405 Method Not Allowed`** and never receives `botMuted`. Tests passed only via mocked `fetchImpl`. | **P0 Blocker:** Add authenticated `POST .../reply` and `POST .../takeover` to `omni-inbox.routes.ts` wired to `InboxService` + `botMuted`. |
| **External no-login client review links** | Flagged in competitive gap #9 as missing (Planable/GHL pattern) | **Partially exists already on disk:** `backend/src/db.js:326-342`, `backend/src/app.js:2973-3040`, and `app.js:2237-2329, 6902-6949` already implement token-hashed, rate-limited, expiring, revocable single-post share links (`/api/posts/:id/share`, `/api/share/:token`, `/comment` with `comment`/`approve`/`changes` and `feedback_only`). | **Refined Scope:** Deploy backend publicly so existing links work off localhost, then extend from single-post links to **batch/calendar review boards**. |
| **New growth modules persistence** | Contacts, Competitors, Sites/Funnels, Campaigns/AI DM live in workspace | **100% `localStorage`-only today:** `backend/src/db.js` (18 SQLite tables + `whatsapp_thread_meta`) has **zero** server tables or REST routes for `sm-contacts`, `sm-competitors`, `sm-sites`, `sm-campaigns`, `sm-ai-dm`, `sm-media-library`, or ordered Carousel slides (`posts.media` is a single `TEXT` column; OpenSpec `carousel-media-assets` is design-only). | **P1 Foundation:** Add normalized server tables + sync endpoints before claiming hosted team parity for growth modules. |
| **CSP compatibility for IndexedDB/OPFS & R2/B2** | Switch media from `localStorage` base64 to OPFS blobs and R2/B2 HTTPS URLs | `index.html:7` currently sets `img-src 'self' data: https:; media-src 'self' data:;` — **blocks both `blob:` previews AND `https:` video playback!** | **P0 Required Delta:** Update to `img-src 'self' data: blob: https:; media-src 'self' data: blob: https:;` while keeping `script-src 'self'; style-src 'self'`. |
| **SQLite custom JS functions on D1/Turso/Neon** | Offload `backend/` SQLite to Turso, D1, or Neon | `backend/src/db.js:12-28` registers custom JS SQLite functions `omni_norm` and `omni_search` via `db.function(...)`. Neither Cloudflare D1, Turso remote LibSQL, nor Neon Postgres supports JS-registered SQL functions. | **P1 Prerequisite:** Migrate `omni_norm`/`omni_search` queries to JS-computed shadow columns (`handle_norm`, `search_norm`) written on insert/update. |
| **Existing OpenAI-compatible AI bridge** | Need to build AI LLM HTTP client from scratch | `whatsapp-tool/apps/api/src/ai/providers.ts` + `grounding.ts` **already implement** `AI_PROVIDER_MODE=http` (`AI_API_BASE_URL` OpenAI-compatible chat client) + `HANDOVER` token + grounding validation. | **Accelerator:** Reuse this exact pattern to plug Ollama (`localhost:11434/v1`), Groq, or Cloudflare Workers AI into both WhatsApp and `campaigns-ai.js` at $0. |
| **Publishing provider reality in `backend/src/`** | 19 platforms listed in Composer/Accounts | `backend/src/connect-team.js:32` supports `['bulkpublish', 'upload-post', 'manual']`; `backend/src/scheduler.js:400-481` automates ONLY via **BulkPublish MCP** (16 platform entries / 15 slugs; response schema still marked uncertified in `scheduler.js:396-399`). Zero direct native OAuth/Graph/YouTube/ATProto adapters exist yet. | **P1/P2 Roadmap:** Add native $0 direct adapters starting with zero-audit protocols (Bluesky, Mastodon, Telegram, Discord), then Meta IG/FB Pages & YouTube. |
| **Onboarding step-3 truthfulness (`app.js:6652`)** | Step 3 (`Connect an account`) stays stuck incomplete in local mode | Confirmed on disk: `app.js:6657` intentionally prevents marking local handles as connected (`Issue 22/164`) to preserve honest local vs. hosted truth. | **UX Design Rule:** Make local onboarding completable via an explicit *"Local workflow ready"* track while keeping *"Hosted provider connection"* truthfully separate. |
| **Sites form preview (`sites-funnels.js:111`)** | Preview inputs are disabled | Confirmed on disk: both preview and standalone export (`forExport=true`) render `<input ... disabled><button disabled>`. Static `best`/`bestLabel` times confirmed in `app.js:29-129`; 7 visual blocks confirmed in `sites-funnels.js:12-20`; 3 hardcoded variants confirmed in `app.js:352`; 3 hardcoded WA templates confirmed in `whatsapp-inbox.js:7-11`. | **P1 Polish:** Enable real `<form>` controls in `forExport` (configurable webhook/mailto action) and interactive `postMessage` capture in sandboxed preview. |

---

## 3. Current State vs. Market Parity Matrix (Verified Against Disk)

### A. Seven-Dimension Competitive Matrix

| Dimension | GoHighLevel | Metricool | Buffer | Sprout Social | Later | ManyChat | OmniSocial — Verified On Disk (Local vs. Hosted) |
|---|---|---|---|---|---|---|---|
| **1. Publishing & Carousel UX** | Multi-channel Social Planner, Basic/Advanced Bulk CSV, evergreen queues, external approvals | Multi-platform drag-drop calendar, auto-publish carousels, color-coded Best Times heatmap, Autolists | Clean per-channel caption customization, 10-post free queue, first comment (paid), unlimited AI Assistant | ViralPost® 5-min engagement scoring, Optimal Send Times in compose, Asset Library, multi-step approvals | Visual 3×3 IG/TikTok Grid Planner, 10-item Carousel auto-publish, format-specific Best Times | Messaging-only (no feed planner) | **Local (Verified):** 19 platforms, authentic native previews, 10-slide Carousel reorder (`composer-media.js`), drag-drop Queue & Calendar rescheduling (`app.js:2895`), Reel/Short video Ready gate, local Media Library, CSV import. **Gaps:** `1.5 MB` `localStorage` cap (`composer-media.js:7`), caption variants hardcoded to 3 platforms (`app.js:352`: X, LI Profile/Page), static per-platform `best` times (`app.js:29-129`), no IG 3×3 grid preview, no server `media_assets` table. **Hosted:** Only BulkPublish MCP wired (`scheduler.js:400`), uncertified on staging. |
| **2. Shared WhatsApp & Unified Inbox** | Unified Conversations (WA API, IG DM, FB, SMS, Email, GBP) per contact thread | Unified Inbox (comments + DMs; saved replies paid) | Community Inbox (comments triage; limited free AI replies) | Smart Inbox with **real-time Collision Detection**, tagging, routing, SLA/spike alerts (Standard+ $199/seat) | Social Inbox gated to Growth+ ($50/mo) | Omnichannel Live Chat (IG, WA, FB, TikTok) with human takeover & routing (Pro+ $39/mo) | **Local & Backend (Verified):** Role-checked backend `/assign`, `/takeover`, `/reply` (`backend/src/whatsapp-inbox.js`) + honest local WA sandbox (`whatsapp-inbox.js`) + `whatsapp-tool` Meta Cloud API webhook/inbox engine. **Gaps:** Split across 3 surfaces (`#outreach`, nested Manual Inbox, `#whatsapp`); `omni-inbox.routes.ts` rejects `POST` (`405`); `WHATSAPP_GRAPH_VERSION` defaults to expiring `v21.0`; only 3 hardcoded WA templates (`whatsapp-inbox.js:7-11`); no triage tabs (`Unread/Mine/Unassigned/Resolved`), internal notes, collision alerts, or IG/FB/TikTok DM webhooks. |
| **3. CRM & Attribution** | Full CRM, visual **Kanban Opportunities Pipelines**, deal values, first/last-touch attribution | Basic audience analytics; no CRM pipeline | None | Contact profiles + Salesforce/HubSpot/Zendesk sync (Advanced $399/seat) | Creator link clicks via Linkin.bio only | Active Contacts database, custom fields, tags & segmentation | **Local (Verified):** Unified `#contacts` (`contacts-crm.js`) with dedupe (email/handle/phone), activity timeline, opt-out (DNC) enforcement, 1-click sync from Outreach, Manual Inbox, WhatsApp, and Sites test leads. **Gaps:** 100% `localStorage` (`sm-contacts`), flat 4-stage list (`lead`/`qualified`/`customer`/`opted_out`), no Kanban deal pipeline, no `$` deal value, no UTM/campaign attribution fields, no CRM CSV import/export. |
| **4. Competitor Intelligence** | None natively | 5 locked competitors free / 100+ paid: growth, cadence, engagement, top posts | None | Competitor Reports (IG, FB, X share of voice & engagement) on Professional+ ($299/seat) | Basic industry benchmarks | None | **Local (Verified):** Niche/account-matched suggestions with Accept/Dismiss, custom tracking, honest `—` for unknown metrics (never zeros), 1-click `Create post draft` handoff (`competitors.js`). **Gaps:** 100% `localStorage` (`sm-competitors`), curated static bank + manual entry only; no live ToS-compliant public API polling (IG Business Discovery, YouTube `channels.list`/RSS, Meta Ad Library, Bluesky/Mastodon). |
| **5. Sites, Funnels & Link-in-Bio** | Drag-drop multi-page Websites & Funnels, **A/B Split Testing**, custom domains, forms/calendars | **SmartLinks** link-in-bio with click tracking (paid only) | **Start Page** mobile micro-landing page (free) | None | **Linkin.bio** clickable IG/TikTok post-grid landing page | Landing opt-in widgets only | **Local (Verified):** Multi-page Sites & multi-step Funnels, 7 visual blocks, CSP-clean sandboxed custom HTML preview (`site-preview.css`), Desktop/Tablet/Mobile preview, immutable versions + rollback, standalone HTML export, test lead -> `#contacts` (`sites-funnels.js`). **Gaps:** 100% `localStorage` (`sm-sites`), `sm-bio` trapped as plain text list in Library instead of 1-click Link-in-Bio micro-site, form inputs hardcoded `disabled` even in export (`sites-funnels.js:111`), no A/B split testing, no live custom-domain hosting. |
| **6. Paid Ads & AI DM Workflows** | Ad Manager (Meta/Google) + Conversation AI (Suggestive & Auto-Pilot) + Workflows | Unified Ads Hub (Google/Meta/TikTok analytics) + **Metricool Flows** (IG/TikTok comment-to-DM) | Unlimited AI caption assistant; no Ads or DM flows | Paid reports (Professional+); Trellis AI + Advanced chatbots | Meta Ads analytics on Scale ($110/mo); 5–100 AI caption credits | Category leader: **Visual Flow Builder** for IG Comment-to-DM, Story replies, WA broadcasts | **Local (Verified):** Campaign drafts linked to Funnels, live Sponsored preview, mandatory owner spend-cap approval gate (`#ask-dialog`, zero live spend), draft-first AI DM sandbox enforcing opt-out & human escalation (`campaigns-ai.js`); **voice/audio explicitly on hold**. **Gaps:** 100% `localStorage`, single-turn keyword->FAQ matcher (no Comment-to-DM triggers or multi-step visual flows), no free LLM drafting wired into Compose/DM (despite `whatsapp-tool` already having `AI_PROVIDER_MODE=http`), no live Meta/Google Ads API sync. |
| **7. First-Run Onboarding & Team Review** | Agency **Snapshots** (1-click prebuilt setups) + guided sub-account wizard | Connect brand -> instant 30-day analytics & best-time heatmap | 3-step checklist: connect 3 channels -> posting times -> 1st post | Dedicated/guided onboarding + setup wizard | Connect IG -> immediate visual grid & Linkin.bio prompt | 3-step IG Connect -> pick Comment-to-DM template -> live test | **Local & Backend (Verified):** Honest local vs hosted badge, 1-step Quick Add Account + Clear Starter Samples bar, header Notifications/Profile (`shell-chrome.js`), team invites/roles + single-post no-login `share_links` in backend (`backend/src/app.js:2973`). **Gaps:** `#onboard` Step 3 (`app.js:6652`) cannot finish locally; starter samples mix with real accounts until cleared; closed-registration invite self-service open; no batch/calendar review share link. |

### B. Top 10 Product & UX Gaps (Separated by Zero-Cost Feasibility)

#### Category A — Free-Tier / Local-Achievable Wins ($0/mo, shippable now in browser + Express/SQLite)
1. **1.5 MB `localStorage` Media & Carousel Ceiling (`composer-media.js:7`)** — Blocks real 1080p Reels/Shorts and 10-slide Carousels. *Fix:* Migrate binary media to **OPFS** + metadata/thumbs to **IndexedDB** + `navigator.storage.persist()` + minimal `index.html:7` CSP `blob:`/`https:` update.
2. **Hardcoded 3-Platform Caption Variants (`app.js:352`) & Missing IG 3×3 Visual Grid Preview** — Cross-posting customization only exposes X and LinkedIn. *Fix:* Dynamic per-selected-destination tabs (caption, first comment, alt-text, aspect-ratio warning) across all 19 platforms + 3×3 Visual Feed Grid preview toggle in Queue/Calendar.
3. **Fragmented Inbox Without Triage Filters, Saved Replies, Internal Notes, or Collision Alerts** — Outreach, Manual Inbox, and WhatsApp are split across 3 views; WhatsApp has only 3 hardcoded templates (`whatsapp-inbox.js:7-11`). *Fix:* Unified triage bar (`Unread / Mine / Unassigned / Resolved`), search, custom saved-reply snippets, internal team whisper notes, and lightweight Express thread-presence collision indicator.
4. **Contacts CRM Missing Kanban Pipeline, Deal Value & UTM Attribution (`contacts-crm.js`)** — Flat 4-stage list cannot replace GoHighLevel daily pipeline tracking. *Fix:* Toggleable Kanban Opportunities board with `$` deal values, stage conversion totals, auto-captured UTM/campaign/funnel attribution from `#sites` & `#campaigns`, and CSV import/export.
5. **Flat Single-Turn FAQ Matcher Instead of Visual Comment-to-DM Flows & Free LLM Drafting (`campaigns-ai.js:74`)** — Cannot model ManyChat / Metricool Flows (Comment keyword -> public reply + DM + capture email -> tag CRM). *Fix:* Draft-first visual `Trigger -> Condition -> Action` Flow Builder + multi-turn simulator + optional BYO free LLM (`Ollama` local / `Groq` / `Workers AI`) running strictly *after* deterministic opt-out/escalation gates.
6. **Disconnected Bio Links (`sm-bio`) & Disabled Site Export Forms (`sites-funnels.js:111`)** — Bio links sit as a text list in Library; Site/Funnel form blocks render `disabled` inputs even when exported. *Fix:* 1-click **Link-in-Bio micro-site generator** synced to `sm-bio` + post grid, working form actions in standalone HTML exports, interactive `postMessage` lead capture inside preview iframe, and local Funnel Step A/B variant comparison.
7. **Incomplete Local First-Run Onboarding (`app.js:6652`)** — Step 3 (`Connect an account`) stays permanently open locally while starter samples mix into user accounts. *Fix:* 60-second role-aware Onboarding Wizard (Creator / Agency / Brand) with isolated toggleable Demo Mode and an honest *"Local workspace ready"* completion track separate from optional hosted OAuth setup.

#### Category B — Hosted-Provider-Gated Milestones (Require Public HTTPS Hosting, App Review, Webhooks, or Owner Billing)
8. **Live Multi-Platform Publishing, Token Refresh & Partial-Failure Recovery** — Ship zero-audit $0 direct adapters first (Bluesky, Mastodon, Telegram, Discord), then Meta IG/FB Pages & YouTube via R2/B2 media staging, then TikTok (post-Client Audit). Preserve honest Manual / BYO-Key status for Facebook Groups and X.
9. **Live WhatsApp Cloud Delivery, Companion Write Bridge & Omnichannel Webhooks** — Upgrade `WHATSAPP_GRAPH_VERSION` off expiring `v21.0`, add `POST /reply` + `POST /takeover` to `whatsapp-tool`'s `omni-inbox.routes.ts`, enforce the 24h CSW timer + 1,000 free monthly service-message meter, host existing `share_links` publicly (+ batch review boards), and later add Meta IG/FB DM webhooks.
10. **Live Insights Sync, Data-Driven Send Times, Public Competitor APIs & Owner-Approved Ads ROAS** — Replace static `app.js:29-129` `best` times and manual stats/competitors with authorized Insights + ToS-compliant public APIs (IG Business Discovery, Meta Ad Library, YouTube `channels.list`/RSS, Bluesky/Mastodon), plus optional owner-approved Meta Ads read/paused-draft sync (zero spend without explicit approval; voice/audio remains on hold).

---

## 4. Free-Tier ($0/mo) Production Architecture & API Reality Check

### A. Recommended 2026 $0/mo Starter Production Stack Blueprint

| Architectural Layer | Local-First ($0, Zero Account) | Hosted Multi-User SaaS ($0 Starter Tier) | Disk-Verified Codebase & Owner-Rule Constraints |
|---|---|---|---|
| **Frontend App + Marketing Site** | Static HTML/CSS/JS + PWA (`sw.js`) | **Cloudflare Pages** (Free: unlimited static bandwidth, 500 builds/mo, 20k files, 25 MiB/file, **no credit card required**) | **Avoid Vercel Hobby** — Vercel Legal Terms restrict Hobby strictly to non-commercial/personal use. Marketing site (`website/*`) stays untouched. |
| **Media & Carousels** | **IndexedDB** (metadata & thumbs) + **OPFS** (large videos/carousels) + `navigator.storage.persist()` | **Cloudflare R2** (10 GB/mo free, 1M Class A, 10M Class B, **$0 egress always**; *card required for KYC*) **OR** **Backblaze B2** (10 GB always free, **no card required**, free egress 3× storage or unlimited via Cloudflare Bandwidth Alliance) | **Required CSP edit (`index.html:7`):** Change `img-src 'self' data: https:; media-src 'self' data:;` -> `img-src 'self' data: blob: https:; media-src 'self' data: blob: https:;`. Keep `script-src 'self'; style-src 'self'` strict. |
| **API + Scheduler Backend** | `backend/` (`express` + `node:sqlite`, Node ≥22.5) | **Path A (Fastest Ship, Lowest Refactor — $0):** **Render Free** Web Service (750 hrs/mo, 512 MB RAM) + **Turso Free** (LibSQL: 500 MB, 500M reads/mo, 10M writes/mo) or **Neon Free** (Postgres: 1 GB/project, 100 CU-hrs/mo, ms auto-wake) + **GitHub Actions / Cloudflare Cron** trigger for due posts. *(Never put SQLite on Render's ephemeral disk!)*<br>**Path B (Best Long-Term $0 Edge):** Port `backend/src/` to **Cloudflare Workers + D1** (100k req/day, 10 ms CPU, 5 GB D1, 5M reads/day, 100k writes/day, built-in Cron Triggers, zero cold start). | **`backend/src/db.js:12-28` Migration Gate:** Custom JS SQLite functions `omni_norm` and `omni_search` (`db.function(...)`) do NOT run on D1, Turso remote, or Neon -> replace with JS-computed normalized columns (`handle_norm`, `search_norm`) on write. **Avoid Fly.io** (Legacy Hobby retired Oct 2024; $5/mo credit requires card & bills from $0.01 on overage) and **Supabase Free** (hard-pauses after 7 days inactivity, breaking webhooks). |
| **WhatsApp Companion (`whatsapp-tool/`)** | Local fixture mode (`AI_PROVIDER_MODE=fixture`, stub adapter) | **Render Free / Workers** + **Neon Free** Postgres (1 GB, ms auto-wake; already uses `pg`) + Upstash/in-memory queue fallback when Redis is absent | **Urgent:** Bump `WHATSAPP_GRAPH_VERSION` from `"v21.0"` (expires Jan 21, 2027) in `whatsapp-tool/apps/api/src/config/env.ts:108`; add `POST /reply` + `POST /takeover` to `omni-inbox.routes.ts`. |
| **User Sites & Funnels Custom Domains** | Local preview + standalone HTML export (`sites-funnels.js`) | **Cloudflare Workers + R2/KV + Cloudflare for SaaS** (**100 Custom Hostnames FREE** with automatic TLS via CNAME validation; $0.10/domain after 100) | Subdomains (`www.`, `go.`, `pages.`) work at **$0** via CNAME. Apex/root proxying without CNAME flattening requires Enterprise/paid add-on — default $0 UI to subdomains. |
| **Live AI DM & Caption Drafting** | **Ollama local** (`http://localhost:11434/v1`, OpenAI-compatible, $0, 100% private — already allowed by `index.html:7` `connect-src http://localhost:*`) | **Cloudflare Workers AI** (10,000 Neurons/day free) **or** **Groq Free** (10 RPM / 100 RPD / 8k TPM / 200k TPD, **no card**) **or** **Gemini API Free Tier** (no card, **non-PII copy only**) | **Privacy Gate:** Google's Gemini Free Tier permits human review & training on prompts — **never send private customer DMs/PII** to Gemini Free! Run `campaigns-ai.js` opt-out & escalation gates *before* any LLM call; reuse `whatsapp-tool`'s `AI_PROVIDER_MODE=http` pattern. **Voice/audio stays on hold.** |

### B. Browser Media Upgrade (IndexedDB + OPFS) & Object Storage Details

1. **Why `localStorage` Breaks Real Creator Workflows:** `composer-media.js:7` enforces `MAX_BYTES = 1500000` (1.5 MB) and stores base64 `data:` strings (+33% overhead) in `sm-media-library` (up to 40 items), competing with all other modules inside a ~5–10 MiB origin `localStorage` cap. Even a 15-second 1080p Reel (15–40 MB) or a 10-slide high-res Carousel fails immediately.
2. **Zero-Cost Local Fix (IndexedDB + OPFS):**
   - Store structured metadata (asset ID, filename, MIME, dimensions, duration, slide order, lightweight thumbnail blob) in **IndexedDB**.
   - Store full binary images/videos in **Origin Private File System (OPFS)** via `navigator.storage.getDirectory()` (no OS file-picker prompt, high-throughput streaming, origin quota scales to a percentage of free disk space).
   - Preview via `URL.createObjectURL(blob)` and always call `URL.revokeObjectURL(url)` on slide removal/navigation; surface real headroom via `navigator.storage.estimate()` and request durability via `navigator.storage.persist()` (auto-granted for installed PWAs).
   - Keep `localStorage` JSON backups portable by exporting asset metadata + remote HTTPS URLs (with explicit honest notice that large local OPFS binaries stay device-local unless backed by R2/B2).
3. **Hosted Object Storage Trade-Off (R2 vs. B2):**
   - **Cloudflare R2:** 10 GB-month free, 1M Class A, 10M Class B, **$0 egress always** (note Cloudflare announced paid standard storage overages above 10 GB moving from $0.015 to $0.0185/GB-mo starting Jan 1, 2027 new / Mar 15, 2027 existing). **Requires credit card for activation/KYC.** Best choice for direct browser presigned `PUT` -> public HTTPS URL required by Meta's Instagram Publishing API.
   - **Backblaze B2:** 10 GB always free, **no credit card required to start**, free downloads up to 3× monthly storage (or **unlimited free egress** when fronted by Cloudflare CDN via the Bandwidth Alliance). Ideal strictly card-free starter fallback.

### C. 2026 Social Publishing & WhatsApp Cloud API Reality Matrix

| Tier / Strategy | Platform(s) | 2026 Cost & Quota Reality | Hard Technical & Policy Gates | OmniSocial Disposition |
|---|---|---|---|---|
| **Tier 1: Immediate $0 Direct API Wins** *(No App Review Wall)* | **Bluesky (ATProto)** | **$0** — 5,000 pts/hr & 35,000 pts/day per DID (`CREATE`=3 pts -> ~1,666 posts/hr); 3k req/5m per IP | ATProto OAuth (PKCE + DPoP + PAR); `com.atproto.repo.createRecord` | **Build First (P1):** Fastest proof of real end-to-end auto-publish. |
| | **Mastodon** | **$0** — default 300 req/5m general, 30 req/30m media uploads per instance | Dynamic per-instance OAuth app registration (`write:statuses`, `write:media`) | **Build First (P1):** Open federation, zero review bottleneck. |
| | **Telegram Channel** | **$0** — BotFather token; 50 MB upload (`sendDocument`/`sendVideo`), 20 MB download, ~5 MB photo URL | Add workspace bot as channel admin; no OAuth review | **Build First (P1):** High utility for creator/agency broadcast channels. |
| | **Discord** | **$0** — 50 req/s global + per-route `X-RateLimit-*` buckets; 20 MiB baseline attachment (scales with server Boost) | Channel Webhook URL (`POST /webhooks/{id}/{token}`), zero OAuth needed | **Build First (P1):** Trivial, reliable, zero-cost delivery target. |
| **Tier 2: Free APIs With Review / Audit Gates** | **Instagram (Meta Graph)** | **$0** — rolling 24h publish quota (50–100 posts/24h; 10-slide carousel = 1 post) | Business/Creator account required; media MUST be public HTTPS URL (R2/B2); pre-check `GET /{IG_ID}/content_publishing_limit` (Error 9 / Subcode `2207042`); **Meta App Review** for public users | **Priority 2 (P2):** Core creator channel; depends on R2/B2 + App Review. |
| | **Facebook Pages** | **$0** — Pages Publishing API (`pages_manage_posts`) | Requires Meta App Review & Page access token | **Priority 2 (P2):** Bundle with Meta App Review alongside IG. |
| | **YouTube (Shorts & Video)** | **$0** — 10,000 general units/day + **dedicated `videos.insert` bucket: 100 uploads/day at 1 pt/call** (replaces legacy 1,600-unit drain) | Unverified OAuth apps capped at 100 test users w/ warning screen; public production scale & quota bumps require **Google OAuth Verification + YouTube Compliance Audit** | **Priority 2 (P2):** High value for Shorts; resumable direct upload. |
| | **TikTok Content Posting** | **$0** — Direct Post (`/v2/post/publish/video/init/`) | Unaudited apps locked to `SELF_ONLY` (private viewing), max 5 users/24h, and fail on public accounts (`403 unaudited_client_can_only_post_to_private_accounts`). Public posting requires **TikTok Client Audit** (strict UX checklist; closed internal agency apps rejected) | **Priority 2 (P2):** Ship Inbox Draft / Private Sandbox first; pass full UX audit before Direct Public Post. |
| | **LinkedIn (Profile vs. Page)** | **$0** — split product tiers | **Profile (`w_member_social`):** self-serve approval. **Company Page (`w_organization_social`):** strictly vetted, **registered legal entity required** (Community Management API). *(Honor `AGENTS.md:88`: keep personal AI/outreach assistant disabled on LinkedIn.)* | Profile publishing viable early; Page API requires business entity vetting. |
| | **Threads, Pinterest, Snapchat, GBP, Tumblr, Reddit** | **$0** (mostly review-gated or rate-limited) | Threads/Pinterest/GBP/Snapchat require individual app review/business verification; Reddit restricts commercial automation | Retain full native previews + manual/copy-paste until staged per-provider review (or optional user-supplied BulkPublish MCP). |
| **Tier 3: Messaging (Free Window + Metered Templates)** | **WhatsApp Business Cloud API** | **Inbound free.** Per-message billing (replaced conversations July 1, 2025). **Effective Oct 1, 2026: 1,000 free delivered Service messages/mo per phone number** inside 24h CSW (non-rollover; overages billed at Utility rate; **card required in Meta Business Manager**). **72h free entry point** via Click-to-WhatsApp ads / FB Page CTA. | Free-form replies ONLY inside open 24h Customer Service Window (CSW). Outside 24h requires pre-approved Marketing/Utility/Auth templates (billed per delivered message by country). **`v21.0` expires Jan 21, 2027!** | **P0/P1 Core:** Wire `omni-inbox.routes.ts` writes, bump to `v26.0`/`v27.0`, add 24h CSW countdown + 1,000-msg monthly meter + mandatory owner spend-approval gate before any billable template/overage. |
| **Tier 4: Permanently Deprecated / Cost-Gated** | **Facebook Groups** | **REMOVED** (Graph API v19.0+) | `publish_to_groups` and `groups_access_member_info` permanently retired with no official replacement | **Keep Honestly Manual / Copy-Paste Only** — never claim FB Group auto-posting. |
| | **X (Twitter)** | **NO ongoing Free Tier in 2026** — Pay-Per-Use Credits: **$0.015/post**, **$0.200/post with URL ("link tax")**, $0.015/DM, $0.005/post read, $0.010/user read, $0.001/owned read | Violates $0/no-mandatory-spend rule if OmniSocial subsidizes API credits | **Keep Manual / Copy-Paste + Optional BYO User X API Key** — never pay X credit fees centrally. |

### D. Safe ToS-Compliant Competitor Intelligence & Free-Tier LLM Guardrails

- **Official Public Competitor APIs Only (Zero Scraping Ban Risk):**
  - **Instagram Business Discovery API** (`GET /v27.0/{IG_USER_ID}?fields=business_discovery.username({TARGET}){followers_count,media_count,biography,media}`): Official endpoint for Business/Creator accounts to inspect public Business/Creator competitors (requires FB Page link + `instagram_basic`, `instagram_manage_insights`, `pages_read_engagement`; excludes personal accounts/Stories).
  - **Meta Ad Library (`GET /v27.0/ads_archive`):** Public transparency archive of active competitor ad creatives/copy (`search_terms`, `search_page_ids`, `ad_reached_countries`; spend/impression bands apply globally to political/issue ads and to commercial ads in EU/UK).
  - **YouTube Data API v3 (`channels.list` — 1 unit/call) + Public Channel Atom/RSS Feeds (0 quota):** Free public subscriber/view counts + latest video cadence.
  - **Bluesky ATProto & Mastodon Public APIs/RSS:** Completely free, open public profiles & post streams.
  - **Hard Exclusions:** **TikTok Research API is restricted to accredited academic/non-profit institutions** (commercial/agency apps ineligible); **X API charges $0.005/post read & $0.010/profile read**. Never build headless scrapers against IG, TikTok, or LinkedIn — retain OmniSocial's honest manual entry (`—` for unknown metrics) on those channels.
- **Free-Tier LLM Inference Architecture (`campaigns-ai.js` + `whatsapp-tool`):**
  1. **Always execute deterministic safety gates BEFORE calling any LLM:** `optOutWords` -> hard DNC block (zero LLM call, zero reply); `escalateWords` -> immediate human takeover route.
  2. **Default to Draft-First (`mode: "suggest"`):** Require human review/send and append disclosure footer; never auto-send without explicit channel permission & owner enablement.
  3. **Tiered $0 Providers (all OpenAI-compatible with `whatsapp-tool`'s existing `AI_PROVIDER_MODE=http`):**
     - **Local / Private Sensitive DMs:** **Ollama** (`http://localhost:11434/v1` — unlimited, $0, 100% on-device, already permitted by `index.html:7` `connect-src http://localhost:*`).
     - **Hosted Default ($0):** **Cloudflare Workers AI** (10,000 Neurons/day free at edge) or **Groq Free Tier** (10 RPM / 100 RPD / 8,000 TPM / 200,000 TPD, no card required).
     - **Public Copy/Caption Only (PII Warning):** **Gemini API Free Tier** (AI Studio Flash/Flash-Lite/Gemma, no card) — **MUST display an explicit warning and block routing private customer DMs/PII**, because Google's free-tier terms permit human review and model training on prompts/outputs.

---

## 5. Prioritized Next-Sprint Action Plan (P0 / P1 / P2)

Every engineering slice below respects OmniSocial's product workflow ([BUILD-PLAN.md](BUILD-PLAN.md) -> OpenSpec proposal -> isolated tests -> Product QA + Technical QA), enforces $0/mo feasibility, keeps voice/audio on hold, and leaves `website/*` and the approved logo untouched.

### P0 — Critical Blockers, Expiring APIs & Local Capacity Ceiling (Ship Immediately)

| Slice | Target Files on Disk | Concrete Engineering Scope ($0 Cost) | Verification / Disk Gate |
|---|---|---|---|
| **P0.1 — Fix Expiring WhatsApp Graph API + Companion Write Bridge** | `whatsapp-tool/apps/api/src/config/env.ts:108`, `whatsapp-tool/apps/api/src/inbox/omni-inbox.routes.ts`, `backend/src/whatsapp-inbox.js`, `whatsapp-inbox.js` | 1) Bump default `WHATSAPP_GRAPH_VERSION` from `"v21.0"` (**expires Jan 21, 2027**) to active `v26.0`/`v27.0`.<br>2) Allow authenticated `POST /internal/omni-inbox/conversations/:id/reply` and `POST .../takeover` in `omni-inbox.routes.ts` (currently returns `405`), wiring replies into `InboxService` and syncing `botMuted` on takeover/resume.<br>3) Add 24h CSW countdown badge + monthly 1,000 free service-message counter + mandatory owner confirmation gate before billable template/overage sends. | Loopback integration test booting BOTH real `backend/` and `whatsapp-tool/` proving `POST /reply` -> `201` receipt and `POST /takeover` -> real `botMuted=true` persistence (zero mocked `fetchImpl` for the bridge test); `whatsapp-tool` Vitest + backend suites pass. |
| **P0.2 — Break the 1.5 MB Media Ceiling via IndexedDB + OPFS** | `composer-media.js`, `index.html:7`, `app.js`, `sw.js`, `openspec/changes/carousel-media-assets/` | 1) Update `index.html:7` CSP minimally: add `blob:` to `img-src`/`media-src` and `https:` to `media-src` (`script-src 'self'; style-src 'self'` unchanged).<br>2) Replace `MAX_BYTES = 1500000` `localStorage` base64 storage with IndexedDB metadata/thumbs + OPFS binary storage + `navigator.storage.persist()` + storage quota meter + proper `URL.revokeObjectURL` cleanup.<br>3) Support real 10–100 MB local Reels/Shorts videos and 10-slide HD Carousels with honest local-device backup notice. | Playwright/Chromium test attaching >5 MB video + 5-slide HD carousel, reloading page, verifying persistence, zero console/CSP errors, and clean memory revocation; strict CSP static test passes. |
| **P0.3 — Honest Local Onboarding & Isolated Demo Mode** | `app.js:6652`, `modules.css`, `workspace.js` | Replace passive `#onboard` box (whose Step 3 cannot finish locally) with a 60-second role-aware setup flow (Creator / Agency / Brand) featuring an explicit toggleable **Demo Sandbox Mode** (isolated from real accounts) and an achievable local completion state separate from optional hosted OAuth setup. | Fresh browser profile completes onboarding in <60s locally without fake "connected" claims; clearing Demo Mode leaves zero starter residue. |

### P1 — High-Impact $0 Daily-Driver UX & Hosted Persistence Foundations (Next Sprint)

| Slice | Target Files on Disk | Concrete Engineering Scope ($0 Cost) | Verification / Disk Gate |
|---|---|---|---|
| **P1.1 — Dynamic 19-Platform Caption Variants + IG 3×3 Visual Grid** | `app.js:352`, `composer-media.js`, `preview.css`, `modules.css` | Replace hardcoded 3-platform `VARIANT_FIELDS` (X, LI Profile/Page) with dynamic per-selected-destination tabs (caption, first comment, alt-text, character/aspect checks) for all 19 targets; add a **3×3 Visual Grid Preview** toggle in Queue/Calendar for Instagram/TikTok profiles. | Chromium test cross-posting to IG + TikTok + Bluesky + X with distinct per-platform variants surviving reload; 3×3 grid reflects scheduled order at 390px and 1366px. |
| **P1.2 — Unified Inbox Triage, Saved Replies, Notes & Collision Guard** | `whatsapp-inbox.js`, `app.js`, `backend/src/whatsapp-inbox.js`, `modules.css` | Add `Unread / Mine / Unassigned / Resolved` filter bar + thread search across WhatsApp & Manual Inbox; replace 3 hardcoded WA templates with user-editable saved-reply snippets; add internal team-only whisper notes; add lightweight 15s presence heartbeat endpoint for Sprout-style teammate collision warnings. | Two-session browser test verifies collision banner when 2 teammates view the same thread, plus saved-reply insert and internal notes never sent externally. |
| **P1.3 — Contacts Kanban Pipeline, Deal Values & UTM Attribution** | `contacts-crm.js`, `sites-funnels.js`, `campaigns-ai.js`, `modules.css` | Add toggleable **Kanban Opportunities Board** (Lead -> Qualified -> Proposal -> Won / Opted-Out) with `$` deal value rollup, auto-captured UTM/Campaign/Funnel attribution on `#sites` leads, and RFC-4180 CSV import/export. | Drag-drop or keyboard stage move updates `$` pipeline totals, reloads cleanly, and exports accurate CSV rows. |
| **P1.4 — Link-in-Bio Micro-Site, Live Export Forms & Funnel A/B Variants** | `sites-funnels.js`, `app.js` (`sm-bio`), `site-preview.css` | Add 1-click **Link-in-Bio generator** synced to `sm-bio` + published post grid; make exported standalone HTML forms (`forExport=true`) functional (configurable webhook URL / `mailto:` instead of `disabled`); wire interactive sandbox `postMessage` lead capture; add Funnel Step A/B variant switcher. | Standalone exported HTML submits cleanly; Link-in-Bio renders mobile-first at 390px with zero CSP errors. |
| **P1.5 — Server Schema Migration & Normalized Shadow Columns (D1/Turso/Neon Ready)** | `backend/src/db.js`, `backend/src/app.js`, `openspec/` | 1) Replace `db.function('omni_norm'/'omni_search')` (`db.js:12-28`) with JS-computed `handle_norm` and `search_norm` columns so `backend/` is portable to **Turso / Cloudflare D1 / Neon** at $0.<br>2) Add SQLite tables + workspace-role-guarded REST endpoints for `contacts`, `competitors`, `sites`, `campaigns`, `ai_dm_config`, and ordered `post_media_assets`. | Full 500+ backend test suite passes with zero `db.function(...)` dependency; Turso/D1 schema dry-run validates cleanly. |
| **P1.6 — Immediate $0 Direct Auto-Publish Adapters (Tier 1 Open Protocols)** | `backend/src/connect-team.js`, `backend/src/scheduler.js` | Implement native direct publishing adapters (zero app-review wall) for **Bluesky (ATProto OAuth)**, **Mastodon (per-instance OAuth)**, **Telegram Bot API**, and **Discord Webhooks** with encrypted credentials, per-destination receipts, and honest retry/failure states. | Unit tests with mock HTTP transport + opt-in staging smoke test posting to owner-owned test channel/server with real delivery ID saved. |

### P2 — Hosted SaaS Launch, Platform App Reviews & Free AI / Public Intel (Following Sprint)

| Slice | Target Files / Infrastructure | Concrete Engineering Scope ($0 Starter Tier) | Verification / Disk Gate |
|---|---|---|---|
| **P2.1 — $0 Hosted Staging Deploy (Cloudflare Pages + R2/B2 + Render/Turso or Workers/D1)** | `backend/`, `whatsapp-tool/`, Cloudflare/Render/Turso/Neon config | Deploy frontend to **Cloudflare Pages** ($0, card-free), media to **Cloudflare R2** (or card-free **Backblaze B2** + Cloudflare CDN), API + Cron to **Cloudflare Workers + D1** (or Render Free + Turso/Neon), and wire public **existing `share_links`** (+ batch calendar review boards) and closed-registration invite recovery. | Real public HTTPS staging smoke: two external browsers complete invite -> upload >5 MB video to R2/B2 -> external no-login client approves -> zero cold-start data loss. |
| **P2.2 — Draft-First Visual DM Flow Builder + Free LLM Adapter (Ollama / Workers AI / Groq)** | `campaigns-ai.js`, `backend/src/`, `whatsapp-tool/apps/api/src/ai/providers.ts` | Upgrade `campaigns-ai.js` from flat keyword-FAQ to a visual `Trigger (Comment/DM/Story/WA) -> Condition -> Draft Action` builder + multi-turn simulator; connect optional **Ollama local**, **Cloudflare Workers AI**, or **Groq Free** strictly *after* deterministic opt-out/escalation gates (explicit PII warning blocking Gemini Free on private DMs; **voice/audio stays paused**). | Test suite proves `STOP` / escalation keywords bypass LLM 100% of the time; Ollama local drafts work offline at $0 with zero CSP violations. |
| **P2.3 — Tier 2 Platform App Reviews (Meta IG/FB Pages, YouTube, TikTok) & Public Competitor APIs** | `backend/src/scheduler.js`, `backend/src/connect-team.js`, `competitors.js` | Complete Meta App Review (IG Content Publishing w/ `content_publishing_limit` pre-check + FB Pages + IG Business Discovery + Meta Ad Library), Google OAuth/YouTube verification (`videos.insert` 100/day + `channels.list`), and TikTok Client Audit (after Inbox Draft sandbox). Keep FB Groups and X honestly labeled Manual / BYO-Key. | Authorized staging accounts publish 10-slide IG Carousel, YouTube Short, and fetch real public competitor metrics while leaving unavailable metrics as `—`. |
| **P2.4 — Custom-Domain Funnels (Cloudflare for SaaS — 100 Free Domains)** | `sites-funnels.js`, Edge Worker + R2/KV | Publish compiled site/funnel bundles to R2/KV and provision up to **100 free Custom Hostnames** (`www.`/`go.` CNAME + auto-SSL via Cloudflare for SaaS) routing live lead submissions directly to workspace `#contacts`. | Live test subdomain resolves over HTTPS with valid TLS cert and inserts lead into workspace Contacts CRM with UTM attribution. |

---

## 6. Verified Sources & Query-Traceable Evidence Index (`research-arindam200`)

All **83 canonical primary URLs** below were verified directly against official vendor documentation, pricing pages, API references, and legal terms (zero affiliate aggregators, zero fabricated pricing, zero unverified claims).

<details>
<summary><strong>Query Group 1 — Competitive Pricing & Suite Benchmarks (GoHighLevel, Metricool, Buffer, Sprout Social, Later, ManyChat) [33 Primary Sources]</strong></summary>

#### GoHighLevel (9)
- [GoHighLevel Platform](https://www.gohighlevel.com/)
- [HighLevel Founder Plan ($497/mo)](https://help.gohighlevel.com/support/solutions/articles/48001180534-introducing-the-highlevel-founder-plan)
- [HighLevel Social Planner](https://help.gohighlevel.com/support/solutions/articles/155000005063)
- [HighLevel Bulk CSV (Basic & Advanced)](https://help.gohighlevel.com/support/solutions/articles/155000005411-prerequisite-for-bulk-csv-basic-and-advance-csv)
- [HighLevel Social Planner Post Approvals](https://help.gohighlevel.com/support/solutions/articles/48001229834-how-to-use-post-approvals-in-social-planner)
- [HighLevel Conversation AI Auto-Pilot Mode](https://help.gohighlevel.com/support/solutions/articles/155000008094-auto-pilot-mode-in-conversation-ai-for-efficient-communication)
- [HighLevel Websites & Funnels Builder](https://help.gohighlevel.com/support/solutions/articles/155000001633)
- [HighLevel Split Testing in Funnels](https://help.gohighlevel.com/support/solutions/articles/48001230918-split-testing-in-funnels)
- [HighLevel Ad Manager](https://help.gohighlevel.com/support/solutions/articles/155000002433)

#### Metricool (6)
- [Metricool Official](https://metricool.com/)
- [Metricool Free vs Paid Plan Differences](https://help.metricool.com/main-differences-between-free-and-paid-plans-bl0v9)
- [Metricool Premium vs Free Plans](https://metricool.com/premium-vs-free-metricool-plans/)
- [Metricool Social Media Planner](https://metricool.com/social-media-planner/)
- [Metricool Flows DM Automation](https://metricool.com/metricool-flows-dm-automation-tool/)
- [Metricool Competitor Tracking](https://help.metricool.com/how-to-add-competitors-in-metricool-sgjjg)

#### Buffer (4)
- [Buffer Pricing](https://buffer.com/pricing)
- [Buffer Pricing & Features Help](https://support.buffer.com/articles/buffer-pricing-and-features-6pJrOPuzIt)
- [Buffer Getting Started with Publishing](https://support.buffer.com/articles/getting-started-with-buffers-publishing-features-adhqleECyT)
- [Buffer Scheduling Posts & Customization](https://support.buffer.com/articles/scheduling-posts-4Qdld7giAZ)

#### Sprout Social (6)
- [Sprout Social Pricing](https://sproutsocial.com/pricing/)
- [Sprout Social Smart Inbox & Collision Detection](https://sproutsocial.com/features/smart-inbox/)
- [Working in the Smart Inbox](https://support.sproutsocial.com/hc/en-us/articles/46903806068237-Working-in-the-Smart-Inbox-Sprout-Bites)
- [Sprout Social ViralPost®](https://sproutsocial.com/features/viralpost/)
- [Sprout Social Optimal Send Times](https://support.sproutsocial.com/hc/en-us/articles/360042762271-Optimal-Send-Times)
- [Sprout Social Professional Plan (Competitor Reports & Approvals)](https://support.sproutsocial.com/hc/en-us/articles/360051650451-Professional-Plan)

#### Later (3)
- [Later Official Pricing](https://later.com/pricing/)
- [Later Multi-Photo Carousel Publishing](https://help.later.com/en/articles/14682369)
- [Later Plans & Limits Help](https://help.later.com/en/articles/14681473)

#### ManyChat (5)
- [ManyChat Official Pricing](https://manychat.com/pricing)
- [ManyChat Subscription Guide](https://help.manychat.com/en/articles/17742215-manychat-subscription-how-to-choose-the-right-one-for-you)
- [ManyChat Pro Plan](https://help.manychat.com/en/articles/17742197-pro-plan)
- [ManyChat Active Contacts Pricing Explained](https://manychat.com/blog/manychat-pricing-explained/)
- [ManyChat Instagram Comment-to-DM Guide](https://manychat.com/blog/instagram-quick-automation-comment-to-dm-guide/)

</details>

<details>
<summary><strong>Query Group 2 — Browser Storage (IndexedDB/OPFS/CSP) & Free Hosted Object Storage (R2/B2) [9 Primary Sources]</strong></summary>

#### Browser Persistence & CSP (5)
- [MDN: Storage quotas and eviction criteria](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)
- [MDN: Origin private file system (OPFS)](https://developer.mozilla.org/en-US/docs/Web/API/File_System_API/Origin_private_file_system)
- [MDN: StorageManager.persist()](https://developer.mozilla.org/en-US/docs/Web/API/StorageManager/persist)
- [MDN: Content-Security-Policy Header](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy)
- [web.dev: Persistent storage](https://web.dev/articles/persistent-storage)

#### Hosted Object Storage (4)
- [Cloudflare R2 Pricing](https://developers.cloudflare.com/r2/pricing/)
- [Cloudflare R2 Changelog (2027 storage rate update)](https://developers.cloudflare.com/changelog/product/r2/)
- [Backblaze B2 Cloud Storage Pricing](https://www.backblaze.com/cloud-storage/pricing)
- [Backblaze: Guide to Free Cloud Tiers](https://www.backblaze.com/blog/free-isnt-always-free-a-guide-to-free-cloud-tiers/)

</details>

<details>
<summary><strong>Query Group 3 — $0/mo Compute, Databases & Custom-Domain Funnels Hosting [14 Primary Sources]</strong></summary>

- [Render Free Tier Documentation](https://render.com/docs/free)
- [Render Pricing](https://render.com/pricing)
- [Fly.io Pricing](https://docs.fly.io/about/pricing)
- [Fly.io Discontinued Plans (Oct 2024 Legacy Hobby)](https://docs.fly.io/about/discontinued-plans)
- [Cloudflare Workers Limits](https://developers.cloudflare.com/workers/platform/limits/)
- [Cloudflare Workers & D1 Pricing](https://developers.cloudflare.com/workers/platform/pricing/)
- [Cloudflare D1 Limits](https://developers.cloudflare.com/d1/platform/limits/)
- [Cloudflare Pages Limits](https://developers.cloudflare.com/pages/platform/limits/)
- [Cloudflare for SaaS Plans (100 Free Custom Hostnames)](https://developers.cloudflare.com/cloudflare-for-platforms/cloudflare-for-saas/plans/)
- [Turso Pricing](https://turso.tech/pricing)
- [Neon Pricing](https://neon.com/pricing)
- [Neon Free Plan: 1 GB per Project](https://neon.com/blog/neon-free-plan-1-gb-per-project)
- [Supabase Free Project Pausing](https://supabase.com/docs/guides/platform/free-project-pausing)
- [Vercel Legal Terms (Hobby Non-Commercial Restriction)](https://vercel.com/legal/terms)

</details>

<details>
<summary><strong>Query Group 4 — Social Publishing, Meta Graph Versioning & WhatsApp Cloud APIs [17 Primary Sources]</strong></summary>

- [Meta Graph API Versioning & Deprecation Schedule (v21.0 -> Jan 21, 2027)](https://developers.facebook.com/docs/graph-api/guides/versioning/)
- [Meta Instagram Content Publishing API](https://developers.facebook.com/documentation/instagram-platform/content-publishing)
- [Meta Developer Community: Facebook Groups API v19 Deprecation](https://developers.facebook.com/community/threads/2076398286093257/)
- [Meta WhatsApp Business Platform Pricing](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing)
- [Meta WhatsApp Legacy Conversation-Based Pricing Reference](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing/conversation-based-pricing)
- [YouTube Data API v3 Quota Cost](https://developers.google.com/youtube/data/determine_quota_cost)
- [YouTube Data API Quota & Compliance Audits](https://developers.google.com/youtube/data/guides/quota_and_compliance_audits)
- [TikTok Content Posting API — Direct Post Reference](https://developers.tiktok.com/doc/content-posting-api-reference-direct-post)
- [LinkedIn Community Management API](https://developer.linkedin.com/product-catalog/marketing/community-management-api)
- [LinkedIn Posts API (Microsoft Learn)](https://learn.microsoft.com/en-us/linkedin/marketing/community-management/shares/posts-api?view=li-lms-2026-11)
- [X API Pricing (Pay-Per-Use)](https://docs.x.com/x-api/getting-started/pricing)
- [X API Rate Limits](https://docs.x.com/x-api/fundamentals/rate-limits)
- [ATProto / Bluesky PDS Rate Limits](https://atproto.com/blog/rate-limits-pds-v3)
- [Mastodon API Rate Limits](https://docs.joinmastodon.org/api/rate-limits/)
- [Telegram Bot API Official Spec](https://core.telegram.org/bots/api)
- [Discord Developer Docs: Rate Limits](https://docs.discord.com/developers/topics/rate-limits)
- [Discord Developer Docs: API Reference](https://docs.discord.com/developers/reference)

</details>

<details>
<summary><strong>Query Group 5 — ToS-Compliant Competitor APIs & Free-Tier LLM Inference [10 Primary Sources]</strong></summary>

#### Public Competitor APIs (4)
- [Meta Instagram Business Discovery API](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-facebook-login/business-discovery)
- [Meta Graph API: Ad Library (`ads_archive`)](https://developers.facebook.com/docs/graph-api/reference/ads_archive/)
- [YouTube Data API v3: `channels.list`](https://developers.google.com/youtube/data/reference/rest/v3/channels/list)
- [TikTok Research API (Academic-Only Eligibility)](https://developers.tiktok.com/products/research-api/)

#### Free-Tier LLM Inference (6)
- [Google AI Studio / Gemini API Pricing](https://aistudio.google.com/docs/pricing)
- [Google AI Studio / Gemini API Rate Limits](https://aistudio.google.com/docs/rate-limits)
- [Groq API Rate Limits](https://console.groq.com/docs/rate-limits)
- [Cloudflare Workers AI Pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/)
- [Ollama API Introduction](https://docs.ollama.com/api/introduction)
- [Ollama OpenAI Compatibility](https://ollama.com/blog/openai-compatibility)

</details>

<details>
<summary><strong>Disk-Verified OmniSocial Codebase & Handbook References Audited</strong></summary>

- Product Handbook: `docs/product/PROGRESS.md`, `docs/product/FEATURES.md`, `docs/product/FEEDBACK.md`, `docs/product/REQUIREMENTS.md`, `docs/product/BUILD-PLAN.md`, `docs/product/COMPETITORS.md`, `docs/product/QA.md`, `AGENTS.md`
- Frontend Workspace: `index.html:7` (CSP), `sw.js` (`omnisocial-v41-r47`), `app.js` (`:29-129`, `:260`, `:352`, `:2237-2329`, `:2895`, `:6652`, `:6902-6949`), `composer-media.js:7`, `whatsapp-inbox.js:7-11`, `contacts-crm.js`, `competitors.js`, `sites-funnels.js:12-20, 111`, `campaigns-ai.js:65-110`
- Backend & Companion: `backend/package.json`, `backend/src/db.js:12-28, 326-342`, `backend/src/app.js:2973-3040`, `backend/src/connect-team.js:32`, `backend/src/scheduler.js:396-481`, `backend/src/whatsapp-inbox.js:135-215`, `whatsapp-tool/apps/api/src/config/env.ts:108`, `whatsapp-tool/apps/api/src/inbox/omni-inbox.routes.ts:36-39`, `whatsapp-tool/apps/api/src/ai/providers.ts`

</details>
