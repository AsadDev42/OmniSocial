# OmniSocial — Product Overview

**Saaray social, aik jagah.** OmniSocial aik free social media management
product hai jahan Instagram, LinkedIn, Facebook, YouTube, TikTok, X aur
Threads aik hi tool se manage hotay hain: post likhna, schedule, calendar,
brand outreach aur analytics. AI agent teams ka plan website/AGENTS.md par hai, tool mein Agents section nahi. Dark/light design, Roman Urdu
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
  (draft → review → ready → posted)
- **Calendar** — mahina view, aaj highlight, post chips, weekly content plan
- **Accounts** — 22 account entries set up (4 Instagram samait, 19 platform types), saaf account rows, followers/notes (Cycle 31: rang walay dot nahi)
- **Connect Accounts** — BulkPublish ke zariye har platform OAuth se connect,
  connected/not checklist jo browser mein save hoti hai
- **Outreach** — brand list, status (sent/followup/followup2/replied/closed),
  day 3+ aur day 7+ follow-up due warnings
- **Agent teams** — tool mein Agents section nahi hai; 5 AI agent teams
  ka asal haal website par hai, poora plan AGENTS.md mein hai
- **Analytics** — followers/reach record aur bar graph
- **Meri team** — employees ki list (naam, kaam, role) browser mein, backend
  ke baghair. Composer mein post kisi employee ko do, queue mein employee se
  filter karo. Email invite aur approval flow backend login ke saath
- **WhatsApp** — `whatsapp-tool/` (Meta Cloud API inbox, AI jawab ka draft,
  chat ke andar shopping, payment jaanch) ka haal aur dashboard. Detail
  WHATSAPP-TOOL.md mein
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
  sync ho jata hai (endpoints/tests ki ginati BACKEND.md mein hai).
  Backend band ho ya chalaya hi na ho to tool localStorage par chalta
  hai, lekin team/workspace, asal connection status, server sync,
  scheduler publish queue aur client share link band rehtay hain.
  Team mein sirf workspace posts aur connections share hotay hain;
  outreach, analytics, inbox aur accounts har user ke personal hain
- Password kabhi nahi manga jata; accounts BulkPublish ke apnay
  connect screen se connect hotay hain <!-- Cycle 28 (729) -->
- API key sirf user ki apni local config mein rehti hai, Git mein kabhi nahi

## Pricing

**Free.** Poora product muft hai:
- Tool aur website open source, MIT license (LICENSE file, GitHub repo)
- BulkPublish ka free plan MCP ke liye hai, lekin us ki had saaf hai:
  sirf 3 channels connect hotay hain aur roz sirf 1 post publish hoti
  hai. Is se zyada chahiye to ya doosra free MCP backup (Upload-Post/
  PostFast) istemal karo, ya copy-paste wala tareeqa; OmniSocial ke
  liye paid plan lazmi nahi hai
- Koi paid subscription, koi credit, koi chhupa kharcha nahi
- Agar koi user apni marzi se kisi service ka paid plan le to wo us ka
  apna faisla hai, OmniSocial ke liye zaroori nahi

## Roadmap

### Ho gaya
- [x] v1 — accounts, post queue, hashtags, templates, best times,
      weekly plan, analytics, AI prompts
- [x] v2 — dark VIP design, sidebar, dashboard, visual calendar,
      search/edit/duplicate, outreach module, export/import fix.
      (Agents section tool mein nahi hai, plan website/AGENTS.md par hai)
- [x] Website — landing page SEO ke saath
- [x] Ready product pack — PRODUCT, ONBOARDING, MCP-CONNECT, CHANGELOG,
      Connect Accounts section
- [x] Optional backend — Express + SQLite, 70 endpoints, scheduler,
      apna MCP server (14 tools), 419 tests pass; tool mein login/sync,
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
- [ ] Unified inbox ka auto-pull (comments/DM khud ana) MCP ke zariye;
      abhi inbox mein record haath se/MCP data se ata hai, khud nahi khinchta
- [ ] Analytics live auto aana; abhi manual record hai aur backend ka
      refresh hook sirf tab kaam karega jab asal live source connect ho
- [ ] Media library (videos/photos/templates aik jagah)
- [x] Bulk schedule, evergreen recycle aur CSV import/export (posts aur brands, ban chukay hain)

## Rules jo product mein built-in hain

- Free tools only, koi paid subscription nahi
- Client ki information kabhi istemal nahi, kisi client ko contact nahi
- Outreach sirf brands/companies ko, influencers ko nahi
- Paisa kharch ya bahar message bhejna user ki approval se
- Reports short Roman Urdu bullet points mein
