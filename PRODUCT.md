# OmniSocial — Product Overview

**Saaray social, aik jagah.** OmniSocial aik free social media management
product hai jahan Instagram, LinkedIn, Facebook, YouTube, TikTok, X aur
Threads aik hi tool se manage hotay hain: post likhna, schedule, calendar,
brand outreach, analytics aur AI agent teams. Dark/light design, Roman Urdu
interface. Default data user ke apnay browser mein rehta hai; aik optional
backend bhi hai jo chalao to sync server par ho jata hai. Publish abhi
copy-paste hai, seedha publish BulkPublish MCP connect honay ke baad hoga.

## Kis ke liye hai

- **Creators aur video editors** jo roz reels/shorts post karte hain aur
  har platform alag kholne se tang hain
- **Chhoti agencies** (jaise Pixel2Tech) jo apnay aur brand accounts
  (@asadf_creations, @pixel_2tech, @candybra.store, @icon.1q) aik jagah
  se chalati hain
- **Freelancers** jo apni personal brand aur client outreach dono track
  karte hain
- **AI-first users** jo apnay AI assistant (Muse, Antigravity, Cursor) ko
  MCP ke zariye social accounts se jorna chahte hain aur sirf bol kar
  post/schedule karwana chahte hain

## Features

### Tool (index.html)
- **Dashboard** — kul posts, ready, drafts, outreach brands, agli posts,
  Pakistan ke best post times
- **Post Likho (Composer)** — platform/date/time/status, media link, har
  platform ki character limit warning (X 280, Threads 500, Instagram 2200,
  LinkedIn 3000), caption templates, "Sab Platforms Ke Liye Copy"
- **Queue** — search, status filter, edit, duplicate, copy, status cycle
  (draft → ready → posted)
- **Calendar** — mahina view, aaj highlight, post chips, weekly content plan
- **Accounts** — 10 accounts, rang walay platform dots, followers/notes
- **Connect Accounts** — BulkPublish ke zariye har platform OAuth se connect,
  connected/not checklist jo browser mein save hoti hai
- **Outreach** — brand list, status (sent/followup/replied), day 3+ aur
  day 7+ follow-up due warnings
- **Agents** — 5 AI agent teams ke cards (Market Research, Growth Planner,
  Creative Studio, Meta Ads, Outreach), poora plan AGENTS.md mein
- **Analytics** — followers/reach record aur bar graph
- **Library** — hashtag bank, AI prompt bank, data export/import backup

### Website (website/index.html)
- Landing page: hero, platforms, features, 5 AI agent teams, MCP
  integration, free pricing, FAQ, SEO meta + og tags, dark/light design

### MCP integration
- BulkPublish MCP (free) connect ho jaye to AI assistant seedha post,
  schedule, analytics aur inbox manage karega — copy-paste tab khatam hoga
- Abhi account connect nahi hua, is liye aaj publish copy-paste hai.
  Yehi sach website par bhi likha hai
- Poora flow MCP-CONNECT.md mein hai

### Data aur privacy
- Default koi server nahi, koi login lazmi nahi, data sirf user ke
  browser (localStorage) mein
- Optional backend (`backend/`) chalao to login karke data server par
  sync ho jata hai (68 endpoints, 170 tests, BACKEND.md). Backend band ho
  ya chalaya hi na ho to tool localStorage par pehle ki tarah chalta hai
- Password kabhi nahi manga jata; accounts sirf official OAuth se
  BulkPublish par connect hotay hain
- API key sirf user ki apni local config mein rehti hai, Git mein kabhi nahi

## Pricing

**Free.** Poora product muft hai:
- Tool aur website open source, MIT license (LICENSE file, GitHub repo)
- BulkPublish ka free plan MCP ke liye kaafi hai
- Koi paid subscription, koi credit, koi chhupa kharcha nahi
- Agar koi user apni marzi se kisi service ka paid plan le to wo us ka
  apna faisla hai, OmniSocial ke liye zaroori nahi

## Roadmap

### Ho gaya
- [x] v1 — accounts, post queue, hashtags, templates, best times,
      weekly plan, analytics, AI prompts
- [x] v2 — dark VIP design, sidebar, dashboard, visual calendar,
      search/edit/duplicate, outreach module, agents section,
      export/import fix
- [x] Website — landing page SEO ke saath
- [x] Ready product pack — PRODUCT, ONBOARDING, MCP-CONNECT, CHANGELOG,
      Connect Accounts section
- [x] Optional backend — Express + SQLite, 68 endpoints, scheduler,
      apna MCP server (14 tools), 170 tests pass; tool mein login/sync,
      backend na ho to localStorage mode
- [x] Light theme, PWA install + offline, delete undo, inline validation

### Agla step
- [ ] BulkPublish MCP connect karke asli publish/schedule live karna
      (user ka free account + OAuth, MCP-CONNECT.md dekho)
- [ ] GitHub Pages par website + tool live karna
- [ ] Optional backend deploy karna ho to Render/Fly (BACKEND.md)
- [ ] Roz 9 baje social trend/competitor scan job (Market Research team)
- [ ] Tool ke andar aik click par caption/hook generate karna
      (Creative Studio team)
- [ ] Har brand ke liye alag workspace/calendar
- [ ] Meta Ads account connect aur pehli paused test campaign
- [ ] WhatsApp/email outreach aur reply tracking auto update

### Baad mein
- [ ] Unified inbox (comments/DM aik jagah) MCP ke zariye
- [ ] Analytics MCP se auto aana, manual entry khatam
- [ ] Media library (videos/photos/templates aik jagah)
- [x] Bulk schedule aur evergreen recycle (ban chukay hain; CSV import abhi baqi hai)

## Rules jo product mein built-in hain

- Free tools only, koi paid subscription nahi
- Client ki information kabhi istemal nahi, kisi client ko contact nahi
- Outreach sirf brands/companies ko, influencers ko nahi
- Paisa kharch ya bahar message bhejna user ki approval se
- Reports short Roman Urdu bullet points mein
