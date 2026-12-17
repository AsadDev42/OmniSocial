# Postiz parity and $0 implementation plan

> Current Hashnode boundary: [Hashnode Pro is required for GraphQL reads and writes](https://hashnode.com/changelog/2026-05-13-graphql-api-paid-access). Manual posting remains separate. Earlier free-API claims below are historical and do not describe current access.

This document compares [Postiz](https://postiz.com/) (open-source repository: [gitroomhq/postiz-app](https://github.com/gitroomhq/postiz-app)) against OmniSocial's current codebase on disk. Every channel, agent surface, and product feature was checked against the owner's two `postiz.com` screenshots, official Postiz documentation, primary platform API docs, and OmniSocial's actual files.

## Where Postiz and OmniSocial stand today

Postiz is an open-source (AGPL-3.0) social media scheduler centered on two differentiators: 30 publishing channels (extending well into developer blogs, newsletters, and niche communities) and an agent-first developer layer (hosted MCP server, CLI, Public REST API, webhooks, and copy-paste guides for 22 AI assistants).

- **Postiz Cloud pricing:** Standard `$29/mo` (5 channels, 2 webhooks, no team members), Team `$39/mo` (10 channels, unlimited team members, RSS auto-posting), Pro `$49/mo` (30 channels), Ultimate `$99/mo` (100 channels, 10,000 webhooks), plus metered monthly quotas for AI images, AI video, and video clipping ([postiz.com/pricing](https://postiz.com/pricing)).
- **Postiz self-hosting footprint:** Free under AGPL-3.0, but its Docker Compose stack runs PostgreSQL, Redis, Temporal, Elasticsearch, and the Postiz application together, which normally requires a paid 2–4 GB VPS.
- **OmniSocial baseline on disk:** Runs locally in any browser at `$0/mo` with zero install, plus an optional single-process Node 22.5+ Express + `node:sqlite` backend (`backend/package.json` has one runtime dependency: `express`) and a verified `$0/mo` starter hosted architecture ([DEEP-RESEARCH-2026-12-14.md](DEEP-RESEARCH-2026-12-14.md)). OmniSocial already ships a local 14-tool MCP server (`backend/mcp-server.js`), 4 zero-audit `$0` direct publishers (`backend/src/direct-publishers.js`), and five full growth modules Postiz does not have: Shared WhatsApp Inbox (`whatsapp-inbox.js`), Contacts CRM Kanban (`contacts-crm.js`), Competitor Intelligence & Improvement Playbook (`competitors.js`), Sites, Funnels & Link-in-Bio (`sites-funnels.js`), and Campaigns, Ads & Draft-First Comment-to-DM Flows (`campaigns-ai.js`).

### Owner guardrails applied to every slice below

1. **$0/mo starter rule:** Zero mandatory paid subscriptions, zero centralized API credit subsidies (such as X pay-per-use credits or metered AI video/Polotno keys), and explicit flags on any third-party card/KYC gate.
2. **Honest local vs. hosted boundaries:** Local browser data (`localStorage`, IndexedDB, OPFS), local stdio MCP, and `Ready` post status are never presented as hosted OAuth connections, live published posts, or delivered customer replies.
3. **Strict CSP and security hygiene:** Preserve `script-src 'self'; style-src 'self'` in `index.html:7`, keep credentials out of Git and rendered DOM HTML, never extract raw user session cookies through browser extensions, and keep the personal assistant disabled on LinkedIn (`AGENTS.md:88`) while retaining LinkedIn in OmniSocial's product channels.
4. **Voice and audio sequencing (`/grill-me` Q1):** Voice notes and phone/audio agents stay on hold per the Dec 14 owner decision and are sequenced after this parity work, pending the owner's `/grill-me` confirmation on unpausing a local `$0` Voice Lab. No paid voice model or audio code enters these Postiz parity slices.
5. **Protected brand assets:** Do not alter the approved rounded L+dot logo or the public marketing site (`website/*`) as a side effect of workspace builds.

---

## Complete 30-channel matrix

The owner's `postiz.com` Channels dropdown lists **30 channels** (3 columns × 10 rows). OmniSocial currently defines **19 platform slots** in `app.js:25-235` (`PLATFORM_DEFS`) and `backend/mcp-server.js:181` (`PLATFORMS`).

- **14 networks overlap** (mapping to 16 of OmniSocial's 19 slots, because OmniSocial separates Facebook Page/Group and LinkedIn Profile/Page).
- **3 channels already in OmniSocial are absent from Postiz's 30-channel menu:** Snapchat, WhatsApp Business (full shared inbox + Meta Cloud API `v26.0`), and Tumblr.
- **16 additional Postiz channels** split cleanly into three engineering buckets:
  - **7 immediate `$0` direct API/webhook wins (zero app-review wall):** WordPress, Dev.to, Hashnode, Listmonk, Slack (Incoming Webhooks), Lemmy, and Nostr. Adding these beside our 4 existing adapters in `backend/src/direct-publishers.js` expands OmniSocial's zero-audit `$0` auto-publishing from 4 to **11 channels**.
  - **2 honest policy/ToS boundaries:** Medium (discontinued new self-serve integration tokens) and Skool (no official publishing API; Postiz uses a session-cookie extension).
  - **7 Tier-2 OAuth or BYO-Key channels:** Dribbble, Twitch, Kick, Whop, Warpcast (Farcaster via Neynar), VK, and MeWe.

Adding Postiz's 16 channels brings OmniSocial to **35 platform slots** covering every Postiz network plus Snapchat, WhatsApp Business, and Tumblr.

| # | Channel | Category | Postiz connection | OmniSocial status on disk | 2026 API & `$0` reality | OmniSocial target action |
|---|---|---|---|---|---|---|
| 1 | **Facebook** | Major social | OAuth (Pages) | **Shipped locally** as `Facebook Page` + `Facebook Group` (`app.js:38-58`); Group marked manual-only in `direct-publishers.js:169` | Pages: `$0`, requires Meta App Review. Groups: `publish_to_groups` permanently removed in Graph API v19.0+. | Keep Page in Tier-2 Meta OAuth; keep Group honestly manual copy-paste only. |
| 2 | **Instagram** | Major social | OAuth (Business & Standalone) | **Shipped locally:** native Feed/Carousel/Reel/Story previews, 10-slide Carousel, 3×3 Grid (`composer-media.js`) | `$0`, Business/Creator account + Meta App Review + public HTTPS media URL (R2/B2). | Tier-2 Meta OAuth + R2/B2 staging; wire dynamic caption variants (`#p-variants-extra`). |
| 3 | **Threads** | Microblog | OAuth | **Shipped locally:** native preview, 500-char limit (`app.js:115`) | `$0`, Meta Threads API requires Meta App Review. | Tier-2 Meta OAuth bundle alongside IG/FB Pages. |
| 4 | **LinkedIn** | Professional | OAuth (Profile & Company Page) | **Shipped locally** as `LinkedIn Profile` + `LinkedIn Page` (`app.js:60-80`, 3,000 chars) | Profile (`w_member_social`) self-serve `$0`; Company Page (`w_organization_social`) requires legal-entity Community Management approval. | Tier-2 OAuth for product users (keep automated personal outreach off per `AGENTS.md:88`). |
| 5 | **Bluesky** | Open social | Direct handle + App Password | **Shipped local + backend adapter:** `direct-publishers.js:107` (ATProto, 300 graphemes, `$0`, `15/15` unit tests) | `$0`, zero app review (5,000 pts/hr, 35,000 pts/day per DID). | Wire `direct-publishers.js` into `scheduler.js` immediately (Slice P-3). |
| 6 | **X (Twitter)** | Microblog | OAuth | **Shipped local + honest boundary:** weighted 280-char counter (`x-text.js`), `direct-publishers.js:182` marks pay-per-use | No ongoing `$0` tier in 2026: pay-per-use credits (`$0.015/post`, `$0.200/post` with URL). | Keep honestly Manual / Copy-Paste + optional user BYO X API key; never subsidize X credits. |
| 7 | **TikTok** | Short video | OAuth | **Shipped locally:** 9:16 preview + Reel/Short video Ready gate (`app.js:93`) | `$0`, unaudited apps locked to private `SELF_ONLY` (max 5 users/24h); public Direct Post requires TikTok Client Audit. | Tier-2 OAuth (Inbox Draft / Private Sandbox first, then Client Audit). |
| 8 | **YouTube** | Video / Shorts | OAuth (shared Google client) | **Shipped locally:** native Video/Shorts preview, 5,000-char desc + 100-char title note (`app.js:82`) | `$0`, 10,000 units/day + 100 `videos.insert` uploads/day bucket; public scale needs Google OAuth Verification + Compliance Audit. | Add explicit Title/Visibility/Playlist fields in Composer; Tier-2 Google OAuth. |
| 9 | **Google My Business** (`Google Business Profile`) | Local search | OAuth (requires Google GBP API approval) | **Shipped locally:** native preview, 1,500-char limit (`app.js:192`) | `$0`, text or 1 image (no video); requires Google Business Profile API access request approval. | Add GBP Offer/Event post fields (coupon, dates); Tier-2 Google OAuth. |
| 10 | **Reddit** | Community | OAuth + dynamic subreddit flairs | **Shipped locally:** native preview, 40,000-char limit (`app.js:181`) | Commercial automation restricted under Reddit Data API terms; requires app approval. | Add subreddit/title/flair fields in Composer; keep manual handoff or user BYO OAuth. |
| 11 | **Telegram** (`Telegram Channel`) | Messaging / Broadcast | Bot token + Channel ID | **Shipped local + backend adapter:** `direct-publishers.js:138` (Bot API `sendMessage`/`sendPhoto`, `$0`) | `$0`, zero review; add BotFather bot as channel admin. | Wire `direct-publishers.js` into `scheduler.js` immediately (Slice P-3). |
| 12 | **Discord** | Community chat | Bot / Channel integration | **Shipped local + backend adapter:** `direct-publishers.js:154` (Incoming Webhook `?wait=true`, 2,000 chars, `$0`) | `$0`, zero review via Incoming Webhook URL. | Wire `direct-publishers.js` into `scheduler.js` immediately (Slice P-3). |
| 13 | **Pinterest** | Visual discovery | OAuth + dynamic board fetch | **Shipped locally:** native pin preview, 500-char limit (`app.js:126`) | `$0`, requires Pinterest Business account + Trial -> Standard app approval + board selection. | Add Board ID & destination URL fields; Tier-2 OAuth. |
| 14 | **Mastodon** | Open federation | Per-instance OAuth | **Shipped local + backend adapter:** `direct-publishers.js:123` (`POST /api/v1/statuses`, `$0`) | `$0`, zero review; open REST API per instance. | Wire `direct-publishers.js` into `scheduler.js` immediately (Slice P-3). |
| 15 | **WordPress** | Blog / CMS | Direct credentials (domain, username, Application Password) | **Missing** | **Immediate `$0` direct API:** WordPress REST API (`/wp-json/wp/v2/posts`) + native Application Passwords (Basic Auth over HTTPS, zero developer app). | **Ship in Slice P-3:** Native article preview (`title`, `excerpt`, `status: draft/publish`, `categories/tags`) + pure-Node adapter in `direct-publishers.js`. |
| 16 | **Dev.to** | Developer blog | Direct API key | **Missing** | **Immediate `$0` direct API:** Forem v1 API (`POST https://dev.to/api/articles`) with free user `api-key` header (zero review). | **Ship in Slice P-3:** Native Markdown article preview (`title`, `tags` max 4, `canonical_url`, `published: false/true`) + pure-Node adapter. |
| 17 | **Hashnode** | Developer blog | Direct API key | **Missing** | **Immediate `$0` direct API:** Hashnode GraphQL (`https://gql.hashnode.com`, `publishPost` / `createDraft`) with free Personal Access Token. | **Ship in Slice P-3:** Native Markdown preview (`publicationId`, `title`, `subtitle`, `tags`, `canonicalUrl`) + pure-Node GraphQL fetch adapter. |
| 18 | **Listmonk** | Self-hosted newsletter | Direct credentials (instance URL, username, password/token) | **Missing** | **Immediate `$0` direct API:** Open-source Listmonk REST API (`POST /api/campaigns` -> draft or start), Basic Auth / API token, zero third-party fees. | **Ship in Slice P-3:** Newsletter preview (`subject`, `list_ids`, `content_type`, default `draft` safety gate) + pure-Node SSRF-guarded adapter. |
| 19 | **Slack** | Team / community chat | OAuth (`SLACK_ID`, `SLACK_SECRET`, 400k chars) | **Missing** | **Immediate `$0` webhook API:** Slack Incoming Webhooks are free on all Slack plans with zero OAuth review (OAuth Slack App optional later for multi-channel picker). | **Ship in Slice P-3:** Native Slack message preview + Incoming Webhook adapter in `direct-publishers.js` (same zero-dep pattern as Discord). |
| 20 | **Lemmy** | Federated Reddit alternative | Direct credentials (instance URL, username, password) | **Missing** | **Immediate `$0` direct API:** Open federated API (`POST /api/v3/user/login` + `POST /api/v3/post`, with v4 endpoint detection as Lemmy 1.0 rolls out). | **Ship in Slice P-3:** Community post preview (`instanceUrl`, `community_id`, `name`, `url`, `body`) + pure-Node SSRF-guarded adapter. |
| 21 | **Nostr** | Decentralized social | Direct private key (`nsec` / hex) | **Missing** | **Immediate `$0` open protocol:** NIP-01 JSON events (`kind: 1`) over public WebSocket relays (zero API keys or fees). Requires BIP-340 Schnorr `secp256k1` signing (Node `node:crypto` does not expose raw BIP-340 natively, so needs one tiny audited pure-JS signer or optional WebSocket worker). | **Ship in Slice P-3:** Note preview + relay list (`wss://...`) + optional audited pure-JS Schnorr signer; never store raw private keys unencrypted or in browser backups. |
| 22 | **Medium** | Publishing / blog | Pasted Medium API key (`title`, `subtitle`) | **Missing** | **Honest policy caveat:** Medium discontinued self-serve Integration Token generation for new accounts. Pre-existing legacy tokens still work, and public RSS feeds (`medium.com/feed/@user`) remain readable. | **Ship in Slice P-3 with honest label:** Native story preview (`title`, `subtitle`, Markdown copy-paste) + optional legacy BYO token adapter + RSS import. Never claim new users can generate fresh Medium API keys. |
| 23 | **Dribbble** | Design portfolio | OAuth (`DRIBBBLE_CLIENT_ID`, `DRIBBBLE_CLIENT_SECRET`) | **Missing** | Free v2 OAuth2 API (~60 req/min); enforces shot `title` + exactly 1 image sized `400×300` or `800×600`; prohibits automated bulk likes/follows. | Native shot preview + dimension checker in Composer; Tier-2 OAuth adapter in Slice P-5. |
| 24 | **Twitch** | Live streaming | OAuth (`TWITCH_CLIENT_ID`, `TWITCH_CLIENT_SECRET`, 500 chars) | **Missing** | Free Twitch Helix API + EventSub (OAuth2, chat announcements / channel info, 500-char limit). | Native stream announcement preview; Tier-2 OAuth adapter in Slice P-5. |
| 25 | **Kick** | Live streaming | OAuth (`KICK_CLIENT_ID`, `KICK_SECRET`, 500 chars) | **Missing** | Public Kick Developer API + webhooks (OAuth2, 500-char chat/announcements). | Native stream announcement preview; Tier-2 OAuth adapter in Slice P-5. |
| 26 | **Whop** | Creator commerce / community | OAuth / Current API | **Missing** | Whop Current API supports products, memberships, announcements, and embedded chat. | Native community post preview; Tier-2 Whop API adapter in Slice P-5. |
| 27 | **Warpcast (Farcaster)** | Web3 social | OAuth via Neynar (`NEYNAR_CLIENT_ID`, `NEYNAR_SECRET_KEY`) | **Missing** | Neynar offers a `$0/mo` Free Plan (10M credits/mo, 600 RPM; `POST /v2/farcaster/cast` = 150 credits), requires user/app signer setup. | Native cast preview (320 bytes); Tier-2 BYO Neynar key adapter in Slice P-5. |
| 28 | **VK (VKontakte)** | Regional social | OAuth (`VK_ID`) | **Missing** | VK ID OAuth app; requires VK developer app registration and scope review for wall posting. | Native post preview; optional Tier-2 OAuth in Slice P-5. |
| 29 | **MeWe** | Private social / groups | OAuth (`MEWE_HOST`, `MEWE_APP_ID`, `MEWE_API_KEY`) | **Missing** | OAuth API supports text + photo to personal Timeline or Group (video uploads unsupported via API). | Native post preview; optional Tier-2 OAuth in Slice P-5. |
| 30 | **Skool** | Paid communities | Browser extension extracting session cookies | **Missing** | **Honest security/ToS boundary:** No official public Skool publishing API exists. Cookie-scraping extensions break silently and risk account locks. | Add native community post preview + clean **Manual Copy-Paste** handoff only. Refuse session-cookie extraction until Skool launches an official API. |
| *+1* | **Snapchat** *(OmniSocial extra)* | Ephemeral / Spotlight | Not in Postiz's 30-channel menu | **Shipped locally:** native preview, 250-char estimate (`app.js:137`) | Public Profile API requires Snapchat approval. | Retain existing preview and Tier-2/manual status. |
| *+2* | **WhatsApp Business** *(OmniSocial extra)* | Shared inbox & Cloud API | Not in Postiz's 30-channel menu | **Shipped local + backend + `whatsapp-tool` v26.0:** shared inbox, customer reply window, local-only preview count, takeover (`whatsapp-inbox.js`) | Inbound free; Oct 2026 1,000 free Service msgs/mo per number inside 24h CSW; templates billed by Meta. | Keep as a core OmniSocial moat over Postiz. |
| *+3* | **Tumblr** *(OmniSocial extra)* | Microblog / blog | Not in Postiz's 30-channel menu | **Shipped locally:** native preview, 4,096-char limit (`app.js:225`) | Free Tumblr v2 OAuth API (`POST /v2/blog/{id}/posts`). | Retain existing preview; optional Tier-2 OAuth later. |

---

## AI agents, MCP server and CLI parity matrix

The owner's second `postiz.com` screenshot shows **24 entries** in the `AI Agents` dropdown.

### The architectural reality behind Postiz's 24-entry menu

Postiz does not maintain 22 separate backend integrations for those 22 named assistants. Every entry in that menu connects through one of **three shared open interfaces**, wrapped in per-agent copy-paste onboarding instructions:

1. **Model Context Protocol (MCP) server:** Postiz exposes `https://mcp.postiz.com/mcp-oauth-dynamic` (Streamable HTTP + OAuth or Bearer API key) with tools such as `integrationList`, `integrationSchema`, and `integrationSchedulePostTool`.
2. **CLI + portable Agent Skill (`postiz-agent`):** Global npm CLI (`npm install -g postiz`) + agent skill (`npx skills add gitroomhq/postiz-agent`) authenticated via `POSTIZ_API_KEY` or `postiz auth:login`, running commands like `postiz integrations:list`, `postiz posts:create`, and `postiz analytics:platform`.
3. **Public REST API + Outbound Webhooks:** API-key authenticated endpoints (`/posts`, `/upload-from-url`, analytics) plus webhooks and an official n8n node (`n8n-nodes-postiz`), covering Make, Zapier, and custom scripts.

### What OmniSocial already has on disk vs. what is missing

OmniSocial already built a working MCP foundation in `backend/mcp-server.js` (979 lines, zero extra npm packages beyond Express, JSON-RPC 2.0 over stdio), tracked `mcp.json`, `mcp.local.json.example`, and `MCP-SETUP.md`:

- **14 working MCP tools on disk** (with explicit MCP `readOnlyHint`, `destructiveHint`, and `idempotentHint` annotations): `list_posts`, `create_post`, `update_post_status`, `delete_post`, `list_accounts`, `list_outreach`, `add_outreach`, `analytics_summary`, `list_workspaces`, `list_connections`, `list_team_members`, `list_inbox`, `update_post_result`, and `publish_queue`.
- **Workspace safety already enforced in MCP:** `create_post` respects approval rules (editors can only create `draft` or `review`, never bypass approval to `ready`), validates grapheme limits (including X weighted length via `backend/vendor/x-text.js`), and never leaks provider tokens in `list_connections`.
- **Verified gaps to close at `$0`:**
  1. **Transport is stdio-only today:** Local coding agents (Claude Code, Cursor, Codex, Antigravity, Gemini CLI) can spawn `node backend/mcp-server.js`, but web/cloud agents (ChatGPT, Claude web, Manus, Muse, Cue) require a **Streamable HTTP MCP endpoint** (`POST /api/mcp`) inside `backend/src/app.js`.
  2. **Roman Urdu descriptions and errors:** Tool descriptions and validation messages in `backend/mcp-server.js:66-175` are still in Roman Urdu, conflicting with OmniSocial's Dec 13/15 plain-English product rule and confusing English-first AI agents.
  3. **No in-app setup hub:** Users must hand-edit `mcp.json` instead of opening an **AI Agents, MCP & CLI Hub** inside OmniSocial with 1-click config copy.
  4. **No scoped Public API keys, CLI binary, Agent Skill, or outbound webhooks:** `backend/src/app.js` currently uses session JWTs (no revocable `api_keys` table), has no `backend/cli.js` wrapper or portable `SKILL.md`, and only fires `AUTH_WEBHOOK_URL` for auth emails (`backend/src/app.js:1129`) rather than post/lead event webhooks.

### All 24 screenshot entries mapped to OmniSocial ($0 architecture)

| # | Postiz AI Agents entry | How Postiz connects it | How OmniSocial connects it at `$0` | Local vs. hosted requirement |
|---|---|---|---|---|
| 1 | **ChatGPT** | Custom MCP connector / OAuth | Streamable HTTP `/api/mcp` + scoped API key (or OpenAPI Action schema) | Hosted HTTPS backend (Render Free / Cloudflare) |
| 2 | **OpenAI dots** | Custom MCP connector / OpenAI plugin | Same Streamable HTTP `/api/mcp` + API key config card | Hosted HTTPS backend |
| 3 | **Claude** | Remote MCP connector or local Claude Desktop stdio | **Works locally now** via `mcp.json` stdio (`node backend/mcp-server.js`); add `/api/mcp` for Claude web | Local stdio now; remote web needs hosted HTTPS |
| 4 | **Claude Duet** | Carries over Claude directory/custom MCP connector | Inherits OmniSocial's Claude MCP connector automatically | Hosted HTTPS (or local Claude Desktop) |
| 5 | **Claude Cowork** | Postiz skill (`npx skills add`) + MCP tools | OmniSocial `SKILL.md` + local stdio MCP or `/api/mcp` | Local stdio now; remote optional |
| 6 | **Claude Code** | MCP server + `postiz-agent` skill / CLI | **Works locally now** (`claude mcp add omnisocial -- node backend/mcp-server.js`) + `omnisocial` CLI + `SKILL.md` | 100% local `$0` |
| 7 | **Codex** | MCP config + CLI skill | **Works locally now** via stdio MCP entry in `~/.codex/config.toml` + `omnisocial` CLI + `SKILL.md` | 100% local `$0` |
| 8 | **Cursor** | `.cursor/mcp.json` + CLI | **Works locally now** via 1-click `.cursor/mcp.json` snippet pointing to `backend/mcp-server.js` | 100% local `$0` |
| 9 | **Gemini** | Gemini CLI extension + hosted MCP | **Works locally now** via Gemini CLI `settings.json` stdio MCP + `SKILL.md`; `/api/mcp` for web | Local CLI now; web needs hosted HTTPS |
| 10 | **OpenClaw** | Local personal agent + `npx skills add` | Portable `omnisocial-agent/SKILL.md` + `backend/cli.js` (`OMNI_API_KEY`) | 100% local `$0` |
| 11 | **Hermes Agent** | CLI / skill + API key or OAuth | Portable `omnisocial-agent/SKILL.md` + `backend/cli.js` + `/api/mcp` | Local `$0` or hosted |
| 12 | **Grok Bot** | Agent plugin (`/add-plugin`) + API key | Portable skill manifest + `OMNI_API_KEY` REST/MCP endpoint | Hosted HTTPS (or local tunnel) |
| 13 | **Grok Build** | Agent plugin + API key | Same skill manifest + `backend/cli.js` / `/api/mcp` | Local or hosted |
| 14 | **DeepSeek** | DeepSeek Harness (`dsh`) plugin reading API key -> MCP | `dsh` config snippet pointing to `/api/mcp` or stdio MCP + `OMNI_API_KEY` | Local stdio or hosted HTTPS |
| 15 | **Kimi K3** | Kimi Code CLI + MCP server | Kimi Code CLI MCP config snippet (`stdio` locally, `/api/mcp` hosted) | Local stdio now; remote optional |
| 16 | **Muse** | Custom MCP connector URL (OAuth) | Streamable HTTP `/api/mcp` connector card | Hosted HTTPS backend |
| 17 | **Manus** | Official connector or MCP with Bearer API key | Streamable HTTP `/api/mcp` with `Authorization: Bearer omni_...` | Hosted HTTPS backend |
| 18 | **Cue** | MCP client config with Bearer API key | Streamable HTTP `/api/mcp` with `Authorization: Bearer omni_...` | Hosted HTTPS backend |
| 19 | **Rakazo** | OAuth integration connector | Public REST API + scoped API key / webhook trigger (OAuth optional later) | Hosted HTTPS backend |
| 20 | **Perplexity Computer** | `npx skills add` + hosted MCP server | `omnisocial-agent/SKILL.md` + `/api/mcp` | Hosted HTTPS backend |
| 21 | **nanoclaw** | Lightweight Claude Agent SDK container + skill | `omnisocial-agent/SKILL.md` + `backend/cli.js` (Docker-friendly env vars) | 100% local `$0` |
| 22 | **Paperclip** | Agent team orchestrator + CLI + `POSTIZ_API_KEY` | `omnisocial-agent/SKILL.md` + `backend/cli.js` (`OMNI_API_KEY`, draft/review approval enforced by default) | Local `$0` or hosted |
| 23 | **MCP Server** | Hosted `mcp.postiz.com` + self-hosted endpoint | **Already on disk (`backend/mcp-server.js`, 14 tools)** -> upgrade to English + add `POST /api/mcp` Streamable HTTP in `backend/src/app.js` + in-app **AI Agents, MCP & CLI Hub** | Local stdio now; Streamable HTTP on any hosted backend |
| 24 | **AI Agents CLI** | `npm install -g postiz` + `postiz-agent` skill | **Build in Slice P-2:** Zero-dependency `backend/cli.js` (`omnisocial posts:create`, `posts:list`, `accounts:list`, `queue:list`, `analytics:summary`, `publish:tier1`) + `omnisocial-agent/SKILL.md` | 100% local `$0` (or against hosted API URL) |

*Bonus ecosystem parity (Antigravity):* Include an explicit 1-click **Antigravity** MCP/skill config card alongside the 24 entries above so owners using Antigravity connect in one paste.

---

## Full Postiz feature-by-feature parity matrix

| Feature area | What Postiz offers | OmniSocial verified status on disk | Honest local vs. hosted boundary & `$0` path |
|---|---|---|---|
| **Visual Calendar & Multi-Channel Scheduling** | Drag-drop calendar, multi-channel composer, optimal time hints, queue scheduling. | **Shipped locally + backend:** 19 platforms, drag-drop Queue & Calendar (`app.js:2895`), native previews, 100 MB IndexedDB/OPFS media, 10-slide Carousel, IG 3×3 Grid (`composer-media.js`), Reel/Short video Ready gate. | Local planning works offline now. Live auto-publishing works for 4 Tier-1 channels once `direct-publishers.js` wires into `scheduler.js`, expanding to 11 channels in Slice P-3. |
| **Auto-Plug, Auto-Comment & Auto-Repost ("Plugs")** | Internal Plugs (cross-account repost/comment boost) and Global Plugs (auto-comment or auto-repost once a post crosses a like threshold). | **Partial on disk:** First comment (`p-comment`, `app.js:2210`) and Auto-Recycle repeat drafts (`recycle: 0/7/14/30` days, `backend/src/repeat-drafts.js`, `POST /api/posts/:id/repeat`) already work. Missing: Auto-Plug rule builder and cross-account boost queue. | **Slice P-1 (`$0`):** Add delayed self-plug text, cross-account repost draft generation, and custom repeat intervals locally. **Honest hosted limit:** Engagement-threshold triggers ("repost at 50 likes") require live hosted Insights polling (Slice P-5). |
| **Reusable Signatures** | Default or named sign-offs (links, hashtags, CTA footers) auto-appended per channel. | **Partial on disk:** Library has `TEMPLATES` and `TAGSETS` (`app.js:239-251`), but no default per-account/per-platform Signature auto-append with live char-count checking. | **Slice P-1 (`$0`):** Add `sm-signatures` + `signatures` SQLite table, per-account default toggle in Composer, live grapheme-count inclusion, and `list_signatures` MCP tool. |
| **Auto-UTM Link Builder & Shortlinks** | Auto short-link prompt on URLs in Composer with click tracking. | **Partial on disk:** `#sites`, `#contacts`, and `#campaigns` track `utmSource` / `utmCampaign` (`sites-funnels.js:546-547`), and Library stores `sm-bio`, but Composer has no UTM builder or shortlink redirector. | **Slice P-1 (`$0` local):** Auto-UTM Link Builder + saved UTM presets inside Composer (works 100% offline). **Slice P-4 (`$0` optional backend):** Self-hosted `/r/:slug` redirector + click log in `backend/src/app.js` (zero Bitly/Dub cost; clearly marked backend-required). |
| **RSS-to-Post Auto-Drafting** | Turn blog/YouTube/podcast RSS feeds into scheduled posts or drafts (Team `$39/mo` on Cloud; free self-hosted). | **Missing** (only YouTube RSS read hints exist inside `competitors.js`). | **Slice P-4 (`$0`):** Pure-Node SSRF-guarded RSS/Atom feed poller (`rss_feeds` table) creating `draft` or `review` posts automatically (human-in-the-loop by default; zero paid parser API). |
| **Platform-Specific Settings & Dynamic Schema** | Per-channel fields (YouTube title/playlist, Reddit subreddit/flair, Pinterest board, WordPress/Dev.to/Hashnode title/tags/canonical URL) exposed to UI and MCP `integrationSchema`. | **Partial on disk:** `post_type` (`post/reel/story/carousel/video/text`), `comment`, and 3 hardcoded caption variants (`app.js:352`; `#p-variants-extra` placeholder exists in `index.html:182`). Missing structured per-channel metadata and MCP schema tool. | **Slice P-2 & P-3 (`$0`):** Finish dynamic per-destination tabs in `#p-variants-extra`, add structured `platform_meta` JSON (article title, tags, canonical URL, YouTube title/visibility, subreddit, board, Slack channel), and expose `get_platform_schema` in `backend/mcp-server.js`. |
| **Public API, MCP, CLI & Webhooks (n8n / Make / Zapier)** | REST Public API, hosted MCP, `postiz` CLI, `n8n-nodes-postiz`, Make/Zapier webhooks. | **Partial on disk:** Local stdio MCP (`backend/mcp-server.js`, 14 tools) + session-authenticated REST API (`backend/src/app.js`). Missing scoped API keys, Streamable HTTP `/api/mcp`, CLI, `SKILL.md`, outbound event webhooks, and UI Hub. | **Slice P-2 (`$0`):** Ship in-app **AI Agents, MCP & CLI Hub**, English MCP descriptions, `api_keys` table, `POST /api/mcp`, `backend/cli.js`, `omnisocial-agent/SKILL.md`, and HMAC-signed outbound `webhooks` for n8n/Make/Zapier. |
| **Team Approvals, Client Share Links & Customer Grouping** | Team roles, unlisted client approval links, and "Customers" grouping for agency accounts. | **Shipped backend (matches or beats Postiz):** Role-checked approvals (`draft -> review -> ready`, editors cannot self-approve), `audit_log`, multi-workspace isolation, and token-hashed revocable client review links (`/api/posts/:id/share`, `/api/share/:token/comment` with `approve`/`changes`/`comment` and `feedback_only`). | **Slice P-1 & P-4 (`$0`):** Add lightweight **Client / Customer tags** to filter Queue/Calendar inside one workspace, and extend single-post share links into **batch/calendar review boards** (hosted backend required for off-localhost links). |
| **Analytics** | Channel and post metrics dashboard + MCP/CLI analytics endpoints. | **Shipped locally + scoped backend:** Manual records, CSV export, `GET /api/analytics/summary`, `POST /api/analytics/refresh`, `analytics_summary` MCP tool, plus **Competitor Intelligence & Improvement Playbook** (`competitors.js`, absent in Postiz). | Local metrics and CSV export work offline now; live OAuth Insights sync remains hosted-gated until staging provider credentials are verified. |
| **AI Copy Copilot** | Built-in AI text assistant for hooks, rewrites, and threads. | **Partial on disk:** Static `PROMPTS` in Library (`app.js:254`) and BYO `$0` LLM config (`Ollama`, `Groq Free`, `Cloudflare Workers AI`, `Gemini Free` with PII guard) already built in `campaigns-ai.js` — not yet wired into Composer. | **Slice P-4 (`$0`):** Expose the existing BYO `$0` LLM helper directly inside Compose for hook variations, thread splitting, and per-channel rewrites (zero mandatory API spend; preserves Gemini Free PII warning). |
| **Visual Design Editor, AI Images & Video Clipping** | Polotno SDK visual editor (requires Polotno API key), metered AI images/videos, and paid long-form-to-shorts clipping minutes. | **Local media shipped (`composer-media.js`):** 100 MB IndexedDB/OPFS storage, 10-slide Carousel reorder, thumbnails, Reel/Short format gate. No canvas graphic editor or AI video clipping. | **Honest `$0` boundary:** Skip paid Polotno keys and paid AI video APIs. Add a pure client-side **Canvas Quote / Carousel Card & Safe-Zone Cropper** in Slice P-4 (`$0`, zero external calls, strict CSP). Keep AI video clipping optional/BYO external tooling. |
| **Self-Hosting & Deployment** | Open-source AGPL-3.0 Docker Compose (PostgreSQL + Redis + Temporal + Elasticsearch + App). | **Lighter on disk:** Zero-install browser PWA + single-process Node 22.5+ Express + `node:sqlite` (`BACKEND.md`), plus `SHADOW_NORM_SPEC` portability groundwork (`backend/src/db.js:56`). Missing 1-command `Dockerfile` + `docker-compose.yml`. | **Slice P-4 (`$0`):** Add a single-container `Dockerfile` + `docker-compose.yml` (~64–128 MB RAM footprint, mounting persistent SQLite volume) alongside the `$0/mo` Cloudflare Pages + Render Free + Turso/Neon starter blueprint. |
| **Brand Deals / Outreach & Growth Suite** | Post Marketplace (hosted escrow for sponsored posts). **No** WhatsApp inbox, **no** CRM Kanban, **no** Sites/Funnels, **no** Competitor Playbook, **no** Comment-to-DM flows. | **OmniSocial already leads here:** Brand Outreach tracker with opt-out & 3/4-day follow-ups (`#outreach`), 5-column Contacts CRM Kanban with `$` deal values (`contacts-crm.js`), Shared WhatsApp Inbox (`whatsapp-inbox.js`), Competitors Playbook (`competitors.js`), Sites, Funnels & Link-in-Bio (`sites-funnels.js`), and Ads + Visual Comment-to-DM Flows (`campaigns-ai.js`). | Keep Outreach + CRM Kanban as the `$0` self-owned alternative to Postiz's hosted escrow marketplace (zero payment-processing lock-in). |
| **Voice & Audio** | Not a core Postiz feature. | **ON HOLD per Dec 14 owner decision** ([FEEDBACK.md](FEEDBACK.md)). | Sequenced next after parity work per `/grill-me` Q1; do not connect paid voice providers or ship audio code until owner approval. |

---

## Prioritized $0/mo implementation plan

This sequence matches and beats Postiz, Buffer, and GoHighLevel together without adding a single recurring SaaS bill. Every slice follows OmniSocial's Two-Layer QA standard (Product QA on real buttons and save/reload flows first, then Technical QA on CSP, security, contracts, and mobile/desktop layouts).

### Slice P-1 — Immediate $0 Composer growth utilities (local + optional backend sync)

- **Scope:**
  1. **Reusable Signatures (`sm-signatures` + `signatures` table):** Create named sign-offs, set defaults per account/platform, toggle in Compose with automatic live grapheme count and variant preview.
  2. **Auto-UTM Link Builder & Presets:** Inline URL detector in Compose (`#s-composer`) offering 1-click UTM tagging (`utm_source`, `utm_medium=social`, `utm_campaign`, `utm_content`) synced with Contacts/Sites attribution fields (`sites-funnels.js`, `contacts-crm.js`).
  3. **Auto-Plug & Repost Rules:** Extend Compose (`p-comment`, `p-recycle`) with delayed self-plug text, custom repeat cadence, and 1-click "Draft cross-account boost/repost" so multi-account operators replicate Postiz Internal Plugs without live-polling dependencies.
  4. **Customer / Client Grouping Tags:** Optional `client` tag on Accounts and Posts with a fast filter pill on Queue, Calendar, and Overview for agency workspaces.
- **Target files:** `index.html`, `app.js`, `composer-media.js`, `modules.css`, `backend/src/db.js`, `backend/src/app.js` (plus adding new `sm-*` keys to `exportData()`/`importData()`).
- **Disk verification gate:** Create a signature, attach a UTM-tagged link, add a plug + client tag, reload browser, verify persistence, character counts, JSON backup round-trip, strict CSP, and mobile `390px` layout.

### Slice P-2 — AI Agents, MCP & CLI Hub + Public API & Outbound Webhooks ($0)

- **Scope:**
  1. **English + expanded MCP tools (`backend/mcp-server.js`):** Rewrite all 14 tool descriptions and validation messages in plain English, and add `get_platform_schema`, `list_signatures`, `list_contacts`, and `publish_tier1_post` (strictly checking workspace approval and Tier-1 opt-in).
  2. **Scoped Public API Keys + Streamable HTTP MCP (`backend/src/app.js`, `backend/src/db.js`):** Add `api_keys` table (SHA-256 hashed, revocable, workspace-scoped `omni_...` Bearer tokens) and expose `POST /api/mcp` reusing the same JSON-RPC tool registry as `backend/mcp-server.js`.
  3. **Outbound Webhooks (`webhooks` table + dispatcher):** Fire HMAC-SHA256 signed JSON payloads on `post.created`, `post.approved`, `post.ready`, `post.published`, `post.failed`, and `lead.captured` (reusing `direct-publishers.js` SSRF host blocklist) so n8n, Make, and Zapier connect immediately at `$0`.
  4. **Zero-dependency CLI & Portable Skill (`backend/cli.js`, `docs/agents/SKILL.md`):** Wrap the Public API in a clean Node CLI (`posts:list`, `posts:create`, `accounts:list`, `queue:list`, `analytics:summary`) and ship a portable `SKILL.md` for Claude Code, Codex, Gemini CLI, OpenClaw, Hermes Agent, nanoclaw, and Paperclip.
  5. **In-App AI Agents, MCP & CLI Hub:** Add a clean panel under Settings/Integrations with 1-click copyable JSON/CLI config snippets for Claude, Cursor, Codex, Gemini, Antigravity, ChatGPT/OpenAI, OpenClaw/Hermes/Paperclip, and n8n/Make/Zapier, plus honest status indicators separating local stdio from hosted HTTP.
- **Disk verification gate:** Unit tests for `api_keys` auth/revocation, `POST /api/mcp` JSON-RPC calls, outbound webhook HMAC signing + SSRF rejection, `backend/cli.js` smoke run, and browser Product QA clicking Copy Config across all tabs with zero raw secrets rendered in HTML.

### Slice P-3 — Expand Tier-1 $0 direct publishing from 4 to 11 channels + 35-slot Composer

- **Scope:**
  1. **Wire existing 4 Tier-1 adapters (`backend/src/direct-publishers.js` -> `backend/src/scheduler.js`):** Enable end-to-end auto-publishing for Bluesky, Mastodon, Telegram Channel, and Discord with encrypted config storage and honest per-destination receipts.
  2. **Add 7 new `$0` zero-audit direct publishers (`backend/src/direct-publishers.js`):**
     - WordPress REST API (Application Password)
     - Dev.to Forem v1 API (`api-key`)
     - Hashnode GraphQL API (Personal Access Token)
     - Listmonk REST API (Basic Auth / token; defaults to `draft` unless explicitly confirmed)
     - Slack Incoming Webhooks
     - Lemmy API (`/api/v3/post` with v4 fallback detection)
     - Nostr NIP-01 relay publisher (with one minimal audited BIP-340 Schnorr signer; private key encrypted at rest, never exported in plain JSON backups)
  3. **Dynamic Composer fields & native previews:** Finish dynamic per-destination tabs in `#p-variants-extra`, add native previews + structured metadata fields (`title`, `subtitle`, `tags`, `canonical_url`, `list_ids`, `community`, `visibility`) for the 7 new direct channels plus Medium (native preview + Markdown copy + optional legacy BYO token) and Skool (native preview + honest manual copy-paste only).
- **Disk verification gate:** Pure-Node unit tests with injectable `fetchImpl` for all 11 direct adapters (including SSRF, timeout, secret redaction, and non-2xx failure receipts), plus browser preview and reload checks across all new platform types.

### Slice P-4 — RSS-to-Post, Self-Hosted Shortlinks, Composer AI Helper, Batch Review & 1-Command Docker ($0)

- **Scope:**
  1. **RSS-to-Post Importer (`rss_feeds` table + pure-Node Atom/RSS parser):** Poll user-configured blog/YouTube/podcast feeds (SSRF-guarded) and create `draft` or `review` posts automatically with deduplication by item GUID/link.
  2. **Self-Hosted Shortlink Redirector (`/r/:slug` + `short_links` table):** Optional backend route generating short links on the user's own domain and logging click counts at `$0` (honestly disabled in browser-only local mode).
  3. **Composer BYO `$0` AI Rewrite & Canvas Card Tool:** Reuse the existing BYO LLM engine from `campaigns-ai.js` (Ollama local / Groq Free / Cloudflare Workers AI / Gemini Free with PII warning) inside Compose for caption rewrites and thread splits, plus a pure-Canvas quote/carousel card generator (`$0`, zero Polotno fee, strict CSP).
  4. **Batch / Calendar Client Review Links:** Extend existing `/api/posts/:id/share` links (`backend/src/app.js:2973`) to share a filtered date range or client campaign board for 1-pass client approvals.
  5. **1-Command Self-Hosting (`Dockerfile` + `docker-compose.yml`):** Lightweight Node 22 Alpine container serving the frontend + Express/SQLite backend on a single persistent volume (~64–128 MB RAM vs. Postiz's 4-service stack).
- **Disk verification gate:** Unit tests for RSS deduplication/SSRF and `/r/:slug` click logging, browser Product QA for Canvas card export and Composer BYO LLM draft (local Ollama/deterministic fallback), and `docker build` dry run when Docker is available.

### Slice P-5 — Hosted OAuth Tier-2 channels & live Insights (after hosted staging verification)

- **Scope:** Add native previews and Tier-2 OAuth/BYO adapters for Instagram, Facebook Pages, YouTube, TikTok, LinkedIn, Dribbble, Twitch, Kick, Whop, Warpcast (BYO Neynar `$0` tier), VK, and MeWe alongside R2/B2 media staging, live Insights polling, and engagement-threshold Global Plugs. Keep Facebook Groups manual-only, Skool manual-only, Medium legacy-token/manual, and X Manual/BYO-Key.
- **Sequenced after parity (`/grill-me` Q1):** Voice & Human-Touch Audio Lab remains on hold until the owner confirms unpausing a local `$0` Voice Lab.

---

## Verified primary sources

- Postiz product, pricing, and channels: [postiz.com](https://postiz.com/), [postiz.com/pricing](https://postiz.com/pricing)
- Postiz open-source repositories: [github.com/gitroomhq/postiz-app](https://github.com/gitroomhq/postiz-app) (AGPL-3.0), [github.com/gitroomhq/postiz-agent](https://github.com/gitroomhq/postiz-agent)
- Postiz developer and feature docs: [docs.postiz.com/public-api](https://docs.postiz.com/public-api), [docs.postiz.com/agents/mcp](https://docs.postiz.com/agents/mcp), [docs.postiz.com/agents/cli](https://docs.postiz.com/agents/cli), [docs.postiz.com/self-hosting/providers](https://docs.postiz.com/self-hosting/providers), [docs.postiz.com/automation/plugs](https://docs.postiz.com/automation/plugs), [docs.postiz.com/automation/rss-auto-posting](https://docs.postiz.com/automation/rss-auto-posting), [docs.postiz.com/automation/webhooks](https://docs.postiz.com/automation/webhooks), [docs.postiz.com/settings/sets-and-signatures](https://docs.postiz.com/settings/sets-and-signatures)
- Tier-1 `$0` open publishing APIs: [WordPress REST API Handbook](https://developer.wordpress.org/rest-api/), [Forem / Dev.to API v1](https://developers.forem.com/api/v1), [Hashnode GraphQL API](https://apidocs.hashnode.com/), [Listmonk REST API](https://listmonk.app/docs/apis/apis/), [Slack Incoming Webhooks](https://docs.slack.dev/messaging/sending-messages-using-incoming-webhooks), [Lemmy API docs](https://join-lemmy.org/docs/contributors/04-api.html), [Nostr NIP-01 Specification](https://github.com/nostr-protocol/nips/blob/master/01.md)
- Tier-2 & policy-checked platform APIs: [Dribbble API v2](https://developer.dribbble.com/v2/), [Twitch Helix API](https://dev.twitch.tv/docs/api/), [Kick Developer Docs](https://docs.kick.com/), [Whop Developer Docs](https://docs.whop.com/), [Neynar Farcaster API & Pricing](https://neynar.com/), [VK Developer Docs](https://dev.vk.com/)
- OmniSocial baseline references on disk: `backend/mcp-server.js`, `backend/src/direct-publishers.js`, `backend/src/app.js`, `backend/src/scheduler.js`, `backend/src/db.js`, `app.js`, `composer-media.js`, `sites-funnels.js`, `campaigns-ai.js`, `competitors.js`, `contacts-crm.js`, `whatsapp-inbox.js`, [DEEP-RESEARCH-2026-12-14.md](DEEP-RESEARCH-2026-12-14.md), [FEATURES.md](FEATURES.md), [FEEDBACK.md](FEEDBACK.md)
