# Feature gap: what existed before 2026-12-19 and what the app has now

Compared: `0c8c328` (last build with all modules wired) against this branch.

## What happened

Commit `64a4794` ("English-only platform UI + security audit fixes") shrank
`app.js` from about 979 KB to 374 KB, `index.html` from 77 KB to 47 KB, and
removed the `<script>` and `<link>` tags for 16 feature modules. The module
files are still in the repository, byte for byte the same, but nothing loads
them. Section count in `index.html` went from 18 to 10.

The modules cannot be switched back on as they are. A test page that loaded all
of them on top of the current `app.js` threw `ReferenceError` for
`savedPostAccount` and `draftMediaRestorePending`, `TypeError` on missing
elements, and about 500 CSP inline-style violations. They depend on globals and
element ids from the old 979 KB `app.js`. Each one has to be ported, not
re-enabled.

## Restored in this branch

| Feature | Where |
| --- | --- |
| Approved wordmark on app, website home, help, privacy, terms | `index.html`, `website/index.html`, legal pages |
| 18 channel definitions (WordPress, Dev.to, Hashnode, Slack, Lemmy, Medium, Nostr, Instagram Standalone, TikTok Business, Farcaster, Dribbble, Twitch, Kick, Whop, VK, MeWe, Moltbook, Listmonk) | `PLATFORM_DEFS` in `app.js` |
| Team members on this device: add, edit, remove, assign a post, "Assigned to" in the queue | My team, Write a post, Queue |
| Profile card behind the avatar | top bar |
| Add several accounts at once, per platform | Accounts |
| Theme and default time zone | Settings |
| Backend schema, scheduler and team routes dropped by `90c8ecd` | `backend/src` (from PR 133) |

Added after the full audit on 2026-12-20:

| Feature | Where |
| --- | --- |
| First-comment character counter | Write a post |
| Discard draft | Write a post, More actions |
| Queue filter by team member (and "Not assigned") | Queue |
| Keyboard shortcuts entry | profile card |
| Analytics report as Markdown, print or save as PDF | Analytics |
| Competitors "Find with AI" (copy a request, paste the list back; no model runs in the browser) | Competitors |
| Team members in the backup file, cleaned on import; WhatsApp link on a member card when the number has a country code | My team, Settings |
| One app-styled date picker for every date field | all forms |
| Platform connect opens the platform screen from a link in the dialog, never a blank pop-up | Accounts |
| Backup import never changes the sign-in address or email | Settings |
| 10 more MCP tool descriptions (36 in total) | MCP setup |
| WhatsApp shared inbox (`whatsapp-inbox.js`) with local practice mode, plus the companion service check: `cleanWaUrl`, `saveWhatsAppUrl`, `checkWhatsApp` | WhatsApp |
| Contacts CRM (`contacts-crm.js`): people, tags, notes, follow-ups, UTM source | Contacts |
| Campaigns & AI (`campaigns-ai.js`): campaign drafts, AI request copy and paste-back | Campaigns & AI |
| Sites & Funnels (`sites-funnels.js`): multi-page sites, funnels with A/B steps, Link-in-Bio page, sandboxed preview, HTML and ZIP export, versions | Sites & Funnels, Library |
| Connected Comments page: Instagram comments and Meta DMs reader (`meta-inbox.js`), public YouTube comments (`yt-comments.js`), social listening (`listening.js`); read-only | Comments, Messages |
| Backup file now carries contacts, campaigns, sites, competitors, media library and WhatsApp local threads, validated on import | Settings |


## Still missing (module exists on disk, not wired)

| Module | Size | What it gave the user |
| --- | --- | --- |
| `competitors.js` | 94 KB | Competitor benchmarks against your own accounts, signals |
| `composer-media.js` | 209 KB | Upload, crop and edit media, carousels, phone photo drafts |
| `hosted-carousel.js` | 21 KB | Hosted carousel export |
| `public-bio.js` | 4 KB | Publish and unpublish a public bio page |
| `channel-connect.js` | 201 KB | Per-channel connect flows and price notes |
| `assistant.js` | 18 KB | Assistant panel actions |
| `workspace.js` | 17 KB | Workspace assignee filter and employee workspace |
| `shell-chrome.js` | 37 KB | Sync status line, shortcuts button, support entry |
| `complete-ui.js` | 32 KB | Complete-panel tools (approval, replies, PDFs) |

## Composer and settings controls that existed and are gone

First comment as its own field with a counter, caption check, caption
templates, UTM builder, per-platform variants beyond X, bulk composer, discard
draft and draft-conflict choice (newer draft in another tab), media attach with
preview, queue filter by assignee, queue date scope, backend register / sign in /
push / pull buttons with a sync status line, install planner, public bio
publish, first-run entry screen (local or team workspace).

## Suggested order for porting

1. Composer: first comment, caption check, variants, media attach.
2. Queue: assignee filter.
3. (Contacts, Campaigns and Sites are restored.)
4. (WhatsApp and the Meta inbox reader are restored; both need the backend and real connections.)
5. Competitor benchmarks.

Each port should replace Roman Urdu text, avoid inline styles (the CSP blocks
them), and keep the `data-act` registry rule: every `data-act` is registered in
`ACTIONS`.

## Still missing after the 2026-12-20 audit

Not ported, and the backend tests that pin them still fail (about 35 tests, all
for removed features; the main branch had 99 failing before this branch):

- Composer: caption check, per-platform variants beyond X and LinkedIn, media
  library with carousel and alt text, thread builder, YouTube title limit and
  honest preview, UTM builder dialog, link shortener, channel sets.
- Queue and calendar: day scope, pause and shuffle, calendar day and list view,
  best-times overlay, ICS export, dragging undated drafts, newer-draft-in-other-tab
  conflict notice.
- Inbox: saved replies, comment-to-DM rules (Meta inbox, YouTube comments and
  WhatsApp shared inbox are restored, see above).
- Public bio publish.
- Analytics: Excel and PowerPoint reports, top posts, streaks; the rollup
  helpers pinned by the model-QA tests.
- Workspace: OmniTasks panel (`workspace.js`), client authorisation link, 2FA,
  in-app support tickets, API keys, webhooks, short links.
- Website: homepage screenshot tour, "On this device / connected workspace"
  block and call-to-action band, structured-data offers.
- Model-backed AI. The app only builds prompts you copy into your own assistant.
