# OmniSocial v2 — Saaray Social, Aik Jagah

Instagram, LinkedIn, Facebook, YouTube, TikTok, X aur Threads — saaray
platform aik hi tool se manage karo. Dark VIP design, left sidebar navigation,
Roman Urdu interface. Data browser mein save hota hai (localStorage), koi
server nahi, koi login nahi.

## v2 Features

- **Dashboard** — kul posts, ready, drafts aur outreach brands ke stats,
  agli posts, Pakistan ke best post times
- **Post Likho (Composer)** — platform, date, time, status, media link,
  har platform ki character limit warning (X 280, Threads 500, Instagram 2200,
  LinkedIn 3000), caption templates click par composer mein, aur
  "Sab Platforms Ke Liye Copy" button
- **Queue** — search, status filter, edit, duplicate, copy, status cycle
  (draft → ready → posted), delete
- **Calendar** — mahina view, aaj ka din highlight, posts chips ki shakal mein,
  saath weekly content plan
- **Accounts** — 10 accounts har platform ke rang walay dot ke saath,
  aik click mein open, followers/notes save
- **Outreach** — brand add karo (@username, kis account se bheja), status
  sent/followup/replied, day 3+ aur day 7+ follow-up due warnings
- **Agents** — 5 AI agent teams ke cards (Market Research, Growth Planner,
  Creative Studio, Meta Ads, Outreach), poora plan AGENTS.md mein
- **Analytics** — followers/reach record aur bar graph
- **Library** — hashtag bank, AI prompt bank, data export/import backup

## Files

- `index.html` — poora tool, aik file
- `AGENTS.md` — 5 AI agent teams ka plan, kya hai aur kya baqi hai
- `MCP-SETUP.md` — MCP se asli publish/schedule jorna (BulkPublish free)
- `SKILLS-USED.md` — is tool mein istemal honay walay tools/skills
- `mcp.json` — MCP server config (API key apni daalni hai, Git par kabhi nahi)

## Chalana

`index.html` browser mein kholo. Bas.

## Baqi kaam

- BulkPublish free account bana kar accounts OAuth se connect karna,
  phir MCP se seedha publish/schedule hoga (copy-paste khatam)
- Agent teams ko aik aik karke asal automation mein badalna (AGENTS.md dekho)

## Website

`website/index.html` — OmniSocial ki landing page (hero, features, 5 AI
agent teams, MCP integration, platforms, free pricing, FAQ). Dark VIP
design, SEO meta + og tags ke saath. Website se tool (`../index.html`)
ka link hai.

### GitHub Pages par live karna (Asad ke liye, aik dafa ka step)

1. GitHub par repo kholo: https://github.com/AsadDev42/OmniSocial
2. **Settings** tab par jao
3. Left menu mein **Pages** par click karo
4. "Build and deployment" mein Source: **Deploy from a branch**
5. Branch: **main**, folder: **/ (root)**, phir **Save**
6. 1-2 minute baad site live hogi:
   - Tool: https://asaddev42.github.io/OmniSocial/
   - Website: https://asaddev42.github.io/OmniSocial/website/
