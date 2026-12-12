# OmniSocial — All Your Social Accounts, One Place

19 platform types — Instagram, Facebook Page/Group, LinkedIn Profile/Page,
YouTube, TikTok, X, Threads, Pinterest, Snapchat, WhatsApp Business,
Telegram, Discord, Reddit, Google Business Profile, Bluesky, Mastodon,
Tumblr — all managed from one free product. Each platform has a live
preview, you connect once, you can disconnect whenever you like, and there
are team roles. It has a dark/light design and a Roman Urdu
interface. The plan for the AI agent teams is on the website and in AGENTS.md. The tool itself has no Agents section.

The honest status first: publishing is copy-paste for now. Write the post in the tool, put it in the queue,
and at the scheduled time copy the caption and paste it on the platform. Direct
publish/schedule will work once the BulkPublish MCP is connected (creating
the account is Asad's step, see MCP-CONNECT.md). By default the data stays in the user's own
browser (localStorage), no login is required and there is no paid plan.
There is also an optional backend (`backend/`, 70 endpoints, 419 tests). If you
run it, data syncs to the server. If you do not, the tool runs in the browser,
but team/workspace, real connection status, server
sync, the scheduler publish queue and client share links do not
work without the backend (BACKEND.md).

## Product pack — where to start

- **[PRODUCT.md](PRODUCT.md)** — product overview, who it is for,
  features, pricing (free), roadmap
- **[ONBOARDING.md](ONBOARDING.md)** — step by step for a new user:
  connect accounts, first post, schedule, outreach, analytics
- **[BACKEND.md](BACKEND.md)** — the proper backend: API, database, scheduler,
  MCP server, steps to go live
- **[CONNECT-TEAM.md](CONNECT-TEAM.md)** — connect socials once, disconnect
  whenever you like, team roles and approval flow
- **[MCP-CONNECT.md](MCP-CONNECT.md)** — the full flow to connect the BulkPublish MCP: free account, connect all platforms
  with OAuth, API key in a local
  `mcp.json` (never in Git), add it in Muse/Antigravity,
  test commands
- **[COMPLETE-REPORT.md](COMPLETE-REPORT.md)** — the whole platform
  in one place: total counts, recheck, what was fixed, Asad's remaining steps
- **[CHANGELOG.md](CHANGELOG.md)** — v1, v2, website and the ready product pack
- **[AGENTS.md](AGENTS.md)** — the plan for the 5 AI agent teams
- **[MCP-SETUP.md](MCP-SETUP.md)** — a short comparison of the MCP options (BulkPublish, Upload-Post,
  PostFast)
- **[SKILLS-USED.md](SKILLS-USED.md)** — the tools/skills used in
  this tool

## Tool (`index.html`)

- **Dashboard** — stats for total posts, ready, drafts and outreach brands,
  upcoming posts, the best post times for Pakistan
- **Write a post (Composer)** — platform, date, time, status, media link,
  a character limit warning for each platform (X 280, Threads 500,
  Instagram 2200, LinkedIn 3000), caption templates that open
  in the composer on click, and a "Copy for all platforms" button
- **Queue** — search, status filter, edit, duplicate, copy, status cycle
  (draft → review → ready → posted), delete
- **Calendar** — month view, today highlighted, posts shown as chips,
  with the weekly content plan beside it
- **Accounts** — Asad's 4 Instagram accounts set up, a list of the 19 platform types,
  open any with one click, save followers/notes
- **Connect Accounts** — a clear row for each platform, a connect
  button that goes to BulkPublish, and a connected/not connected checklist saved in the browser
- **Outreach** — add a brand (@username, which account it was sent from), status
  sent/followup/followup2/replied/closed, follow-up due warnings at day 3+ and day 7+
- **Agent teams** — the tool has no Agents section. The real status of the 5 AI agent teams
  (Market Research, Growth Planner, Creative Studio, Meta Ads, Outreach)
  is on the website, and the full plan is in AGENTS.md
- **Analytics** — followers/reach records and a bar graph
- **Team** — workspace, email invite, roles (owner/admin/editor/viewer),
  approval flow, audit log
- **WhatsApp** — the status of `whatsapp-tool/` and the route to its dashboard. The tool
  runs separately: Meta Cloud API inbox, AI reply drafts, shopping inside
  the chat, payment checks. Details: **[WHATSAPP-TOOL.md](WHATSAPP-TOOL.md)**
- **My team** — add employees (name, job, role), assign a post to an
  employee, filter the queue by employee. This works in the browser
  without the backend. The email invite part works with backend login
- **Library** — hashtag bank, AI prompt bank, bio links, data export/import
  backup, backend login/sync

To run it: open `index.html` in a browser. That is all. There is a light/dark theme toggle. Once it is live it can also be installed on a phone (PWA) and it works offline.

## Website (`website/index.html`)

Landing page: hero, platforms, features, 5 AI agent teams, MCP
integration, free pricing, FAQ. Dark/light design, with SEO meta + og tags.
The website links to the tool (`../index.html`).

### Going live on GitHub Pages (one-time step)

1. Open the repo on GitHub: https://github.com/AsadDev42/OmniSocial
2. Go to the **Settings** tab
3. Click **Pages** in the left menu
4. Under "Build and deployment", set Source: **Deploy from a branch**
5. Set Branch: **main**, folder: **/ (root)**, then **Save**
6. After 1-2 minutes the site will be live:
   - Tool: https://asaddev42.github.io/OmniSocial/
   - Website: https://asaddev42.github.io/OmniSocial/website/

## MCP — running it from an AI assistant

1. Make a free account on BulkPublish: https://app.bulkpublish.com
2. Connect Instagram, LinkedIn, Facebook, YouTube, TikTok, X, Threads
   with OAuth (you never give a password to any tool)
3. Put the API key in your own local config. The repo's `mcp.json` has no
   BulkPublish server at all (it only has the OmniSocial server of this project,
   Upload-Post and PostFast). The BulkPublish template
   is `mcp.local.json.example`: copy it to `mcp.local.json`
   and put the real key there. That file is in gitignore and will never
   go into Git
4. Add the MCP in Muse / Antigravity / Cursor
5. Say: "Schedule this post for Instagram and LinkedIn tomorrow at 9"

The full flow and test commands are in [MCP-CONNECT.md](MCP-CONNECT.md).

## Files

- `index.html` + `app.css` + `app.js` + `theme.js` — the whole tool (CSS/JS separate, for caching)
- `website/index.html` — landing page
- `PRODUCT.md` — product overview, pricing, roadmap
- `ONBOARDING.md` — guide for a new user
- `BACKEND.md` — backend guide and deploy steps
- `backend/` — optional Express API (70 endpoints), SQLite, scheduler,
  MCP server (14 tools), the tests are counted in BACKEND.md. If you do not run it, the
  tool runs in the browser, but team/sync/share/scheduler stay off
- `CONNECT-TEAM.md` — connect once, disconnect, team guide
- `MCP-CONNECT.md` — the full MCP connect flow
- `SECURITY.md` — security check and limits
- `FINAL-REPORT.md` — final sweep report
- `SEO-CHECK.md` — SEO verdict on 292 items
- `COMPETITORS.md` — comparison with 10 competitors, strengths/weaknesses, where we can win
- `CHANGELOG.md` — v1, v2, website, ready product pack
- `AGENTS.md` — the plan for the 5 AI agent teams
- `MCP-SETUP.md` — comparison of the MCP options
- `SKILLS-USED.md` — the tools/skills used
- `SKILLS-APPLIED.md` — the verdict on each skill/MCP: where it was implemented or why not
- `manifest.webmanifest` + `sw.js` — PWA install and offline cache
- `mcp.json` — tracked MCP config: the OmniSocial server of this project, Upload-Post and
  PostFast (no keys). For BulkPublish, copy
  `mcp.local.json.example` to `mcp.local.json` and put the key
  there. That file is in gitignore
- `LICENSE` — MIT, Asad Farooq

## Remaining work

- Make a free BulkPublish account and connect the accounts with OAuth,
  then publish/schedule will work directly through the MCP (until then it is copy-paste;
  the free plan allows 1 post per day)
- Turn on GitHub Pages to put the website + tool live
- To take the optional backend live, deploy to Render/Fly (BACKEND.md);
  the tool also runs fully without it
- Turn the agent teams into real automation one by one
  (see the PRODUCT.md roadmap and AGENTS.md)

## Design System

A proper design system built on UI/UX Pro Max + Unslop: [DESIGN-SYSTEM.md](DESIGN-SYSTEM.md), tokens in [design-tokens.css](design-tokens.css). The tool and the website both use these same tokens.
