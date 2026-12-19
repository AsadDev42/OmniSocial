# OmniSocial — Product Overview

**All your social accounts, one place.** OmniSocial is a proprietary social media management
product where Instagram, LinkedIn, Facebook, YouTube, TikTok, X and
Threads are managed from one tool: writing posts, scheduling, calendar,
brand outreach and analytics. The plan for the AI agent teams is on the website/AGENTS.md; the tool has no Agents section. It has a dark/light design and a Roman Urdu
interface. By default the data stays in the user's own browser; there is an optional
backend too, and if you run it, sync goes to the server. Publishing is
copy-paste for now; direct publish will come after the BulkPublish MCP is connected.

## Who it is for

- **Creators and video editors** who post reels/shorts every day and
  are tired of opening each platform separately
- **Small agencies** (like Pixel2Tech) that run their own and brand accounts
  (@asadf_creations, @pixel_2tech, @candybra.store, @icon.1q) from one place
- **Freelancers** who track both their personal brand and client outreach
- **AI-first users** who want to connect their AI assistant (Muse, Antigravity, Cursor) to
  their social accounts through MCP and just speak to
  post/schedule

## Features

### Tool (index.html)
- **Dashboard** — total posts, ready, drafts, outreach brands, upcoming posts,
  the best post times for Pakistan
- **Write a post (Composer)** — platform/date/time/status, media link, a
  character limit warning for each platform (X 280, Threads 500, Instagram 2200,
  LinkedIn 3000), caption templates, "Copy for all platforms"
- **Queue** — search, status filter, edit, duplicate, copy, status cycle
  (draft → review → ready → posted)
- **Calendar** — month view, today highlighted, post chips, weekly content plan
- **Accounts** — 22 account entries set up (including 4 Instagram, 19 platform types), clear account rows, followers/notes (Cycle 31: no colored dots)
- **Connect Accounts** — connect each platform with OAuth through BulkPublish,
  a connected/not connected checklist saved in the browser
- **Outreach** — brand list, status (sent/followup/followup2/replied/closed),
  follow-up due warnings at day 3+ and day 7+
- **Agent teams** — the tool has no Agents section; the real status of the 5 AI agent teams
  is on the website, and the full plan is in AGENTS.md
- **Analytics** — followers/reach records and a bar graph
- **My team** — a list of employees (name, job, role) in the browser, without the backend.
  In the composer give a post to an employee, and filter the queue by employee. Email invite and approval flow
  work with backend login
- **WhatsApp** — the status and dashboard of `whatsapp-tool/` (Meta Cloud API inbox, AI reply drafts,
  shopping inside the chat, payment checks). Details are in
  WHATSAPP-TOOL.md
- **Library** — hashtag bank, AI prompt bank, data export/import backup

### Website (website/index.html)
- Landing page: hero, platforms, features, 5 AI agent teams, MCP
  integration, pricing, FAQ, SEO meta + og tags, dark/light design

### MCP integration
- Once the BulkPublish MCP (free) is connected, the AI assistant will manage posts,
  scheduling, analytics and inbox directly — copy-paste will end then
- The account is not connected yet, so today publishing is copy-paste.
  The website says the same true thing
- The full flow is in MCP-CONNECT.md

### Data and privacy
- By default there is no server and no login is required; data is only in the user's
  browser (localStorage)
- If you run the optional backend (`backend/`), you log in and data
  syncs to the server (the counts of endpoints/tests are in BACKEND.md).
  If the backend is off or was never run, the tool runs on localStorage,
  but team/workspace, real connection status, server sync,
  the scheduler publish queue and client share links stay off.
  In a team only workspace posts and connections are shared;
  outreach, analytics, inbox and accounts are personal to each user
- A password is never asked for; accounts are connected through BulkPublish's own
  connect screen <!-- Cycle 28 (729) -->
- The API key stays only in the user's own local config, never in Git

## Pricing

**Proprietary product.** OmniSocial is not open-source software:
- The tool, website, source code, design, and documentation are proprietary. Copyright (c) 2026 Asad Farooq. All rights reserved. See LICENSE and NOTICE.md; no copying, modification, distribution, self-hosting, or derivative use without prior written permission.
- Access and pricing are as offered by OmniSocial. Manual publishing does not require a third-party publishing subscription.
- Optional provider delivery has its own quotas and charges. Upload-Post and PostFast are separate MCP services, not fallbacks in OmniSocial's scheduler. PostFast offers a trial, not a permanent free plan. See [current provider limits and setup requirements](MCP-CONNECT.md).

## Roadmap

### Done
- [x] v1 — accounts, post queue, hashtags, templates, best times,
      weekly plan, analytics, AI prompts
- [x] v2 — dark VIP design, sidebar, dashboard, visual calendar,
      search/edit/duplicate, outreach module, export/import fix.
      (The tool has no Agents section, the plan is on the website/AGENTS.md)
- [x] Website — landing page with SEO
- [x] Ready product pack — PRODUCT, ONBOARDING, MCP-CONNECT, CHANGELOG,
      Connect Accounts section
- [x] Optional backend — Express + SQLite, 70 endpoints, scheduler,
      its own MCP server (14 tools), 419 tests pass; login/sync in the tool,
      localStorage mode if there is no backend
- [x] Light theme, PWA install + offline, delete undo, inline validation

### Next step
- [ ] Connect the BulkPublish MCP and take real publish/schedule live
      (the user's free account + OAuth, see MCP-CONNECT.md)
- [ ] Put the website + tool live on GitHub Pages
- [ ] If you want to deploy the optional backend, use Render/Fly (BACKEND.md)
- [ ] A daily 9 AM social trend/competitor scan job (Market Research team)
- [ ] Generate a caption/hook with one click inside the tool
      (Creative Studio team)
- [ ] A separate workspace/calendar for each brand
- [ ] Connect a Meta Ads account and the first paused test campaign
- [ ] Automatic WhatsApp/email outreach and reply tracking updates

### Later
- [ ] Auto-pull for the unified inbox (comments/DMs arriving by themselves) through MCP;
      for now the inbox gets records by hand/from MCP data, it does not pull by itself
- [ ] Live analytics arriving automatically; for now the record is manual and the backend's
      refresh hook will only work when a real live source is connected
- [ ] Media library (videos/photos/templates in one place)
- [x] Bulk schedule, evergreen recycle and CSV import/export (posts and brands, these are built)

## Rules built into the product

- Free tools only, no paid subscription
- Client information is never used, no client is contacted
- Outreach only to brands/companies, not influencers
- Spending money or sending messages outside needs the user's approval
- Reports in short Roman Urdu bullet points
