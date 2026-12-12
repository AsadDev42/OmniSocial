# OmniSocial — Saaray Social, Aik Jagah

19 platform types — Instagram, Facebook Page/Group, LinkedIn Profile/Page,
YouTube, TikTok, X, Threads, Pinterest, Snapchat, WhatsApp Business,
Telegram, Discord, Reddit, Google Business Profile, Bluesky, Mastodon,
Tumblr — saaray aik hi free product se manage karo. Har platform ka live
preview, aik baar connect, marzi se disconnect, aur team roles ke saath. Dark/light design, Roman Urdu
interface, aur AI agent teams.

Sach pehle: abhi publish copy-paste hai. Post tool mein likho, queue mein
rakho, waqt par caption copy karke platform par paste kar do. Seedha
publish/schedule tab hoga jab BulkPublish MCP connect ho jaye (account
banana Asad ka step hai, MCP-CONNECT.md dekho). Default data user ke apnay
browser mein rehta hai (localStorage), koi login lazmi nahi, koi paid plan
nahi. Aik optional backend bhi hai (`backend/`, 65 endpoints, 115 tests) jo
chalao to data server par sync ho jata hai; na chalao to tool pehle ki
tarah browser mein hi chalta hai (BACKEND.md).

## Product pack — kahan se shuru karein

- **[PRODUCT.md](PRODUCT.md)** — product overview, kis ke liye hai,
  features, pricing (free), roadmap
- **[ONBOARDING.md](ONBOARDING.md)** — naye user ke liye step-by-step:
  account connect, pehli post, schedule, outreach, analytics
- **[BACKEND.md](BACKEND.md)** — proper backend: API, database, scheduler,
  MCP server, live karne ke steps
- **[CONNECT-TEAM.md](CONNECT-TEAM.md)** — socials aik baar connect, marzi se
  disconnect, team roles aur approval flow
- **[MCP-CONNECT.md](MCP-CONNECT.md)** — BulkPublish MCP connect ka poora
  flow: free account, OAuth se saaray platforms connect, API key local
  `mcp.json` mein (Git mein kabhi nahi), Muse/Antigravity mein add,
  test commands
- **[COMPLETE-REPORT.md](COMPLETE-REPORT.md)** — poora platform aik
  jagah: kul counts, recheck, kya fix hua, Asad ke sirf steps
- **[CHANGELOG.md](CHANGELOG.md)** — v1, v2, website aur ready product pack
- **[AGENTS.md](AGENTS.md)** — 5 AI agent teams ka plan
- **[MCP-SETUP.md](MCP-SETUP.md)** — MCP options (BulkPublish, Upload-Post,
  PostFast) ka short comparison
- **[SKILLS-USED.md](SKILLS-USED.md)** — is tool mein istemal honay walay
  tools/skills

## Tool (`index.html`)

- **Dashboard** — kul posts, ready, drafts aur outreach brands ke stats,
  agli posts, Pakistan ke best post times
- **Post Likho (Composer)** — platform, date, time, status, media link,
  har platform ki character limit warning (X 280, Threads 500,
  Instagram 2200, LinkedIn 3000), caption templates click par composer
  mein, aur "Sab Platforms Ke Liye Copy" button
- **Queue** — search, status filter, edit, duplicate, copy, status cycle
  (draft → ready → posted), delete
- **Calendar** — mahina view, aaj ka din highlight, posts chips ki
  shakal mein, saath weekly content plan
- **Accounts** — Asad ke 4 Instagram accounts set up, 19 platform types
  ki list, aik click mein open, followers/notes save
- **Connect Accounts** — har platform ka card, BulkPublish par connect
  button, connected/not checklist jo browser mein save hoti hai
- **Outreach** — brand add karo (@username, kis account se bheja), status
  sent/followup/replied, day 3+ aur day 7+ follow-up due warnings
- **Agents** — 5 AI agent teams ke cards (Market Research, Growth
  Planner, Creative Studio, Meta Ads, Outreach), poora plan AGENTS.md mein
- **Analytics** — followers/reach record aur bar graph
- **Team** — workspace, email invite, roles (owner/admin/editor/viewer),
  approval flow, audit log
- **Library** — hashtag bank, AI prompt bank, bio links, data export/import
  backup, backend login/sync

Chalana: `index.html` browser mein kholo. Bas. Light/dark theme toggle hai, live honay par phone par install (PWA) bhi ho sakta hai aur offline chalta hai.

## Website (`website/index.html`)

Landing page: hero, platforms, features, 5 AI agent teams, MCP
integration, free pricing, FAQ. Dark/light design, SEO meta + og tags ke
saath. Website se tool (`../index.html`) ka link hai.

### GitHub Pages par live karna (aik dafa ka step)

1. GitHub par repo kholo: https://github.com/AsadDev42/OmniSocial
2. **Settings** tab par jao
3. Left menu mein **Pages** par click karo
4. "Build and deployment" mein Source: **Deploy from a branch**
5. Branch: **main**, folder: **/ (root)**, phir **Save**
6. 1-2 minute baad site live hogi:
   - Tool: https://asaddev42.github.io/OmniSocial/
   - Website: https://asaddev42.github.io/OmniSocial/website/

## MCP — AI assistant se chalana

1. BulkPublish par free account: https://app.bulkpublish.com
2. OAuth se Instagram, LinkedIn, Facebook, YouTube, TikTok, X, Threads
   connect karo (password kabhi kisi tool ko nahi)
3. API key apni local `mcp.json` mein daalo — repo wali `mcp.json` mein
   sirf `YAHAN_APNI_KEY_DAALO` hai, asli key Git mein kabhi nahi jayegi
4. Muse / Antigravity / Cursor mein MCP add karo
5. Bolo: "kal 9 baje Instagram aur LinkedIn par ye post schedule karo"

Poora flow aur test commands [MCP-CONNECT.md](MCP-CONNECT.md) mein hain.

## Files

- `index.html` + `app.css` + `app.js` + `theme.js` — poora tool (CSS/JS alag, cache ke liye)
- `website/index.html` — landing page
- `PRODUCT.md` — product overview, pricing, roadmap
- `ONBOARDING.md` — naye user ki guide
- `BACKEND.md` — backend guide aur deploy steps
- `backend/` — optional Express API (65 endpoints), SQLite, scheduler,
  MCP server (14 tools), 115 tests. Na chalao to tool browser mein chalta hai
- `CONNECT-TEAM.md` — aik baar connect, disconnect, team guide
- `MCP-CONNECT.md` — MCP connect ka poora flow
- `SECURITY.md` — security check aur hadain
- `FINAL-REPORT.md` — final sweep report
- `SEO-CHECK.md` — 292 items SEO verdict
- `COMPETITORS.md` — 10 competitors ka muqabla, taqat/kamzori, hum kahan jeet saktay hain
- `CHANGELOG.md` — v1, v2, website, ready product pack
- `AGENTS.md` — 5 AI agent teams ka plan
- `MCP-SETUP.md` — MCP options ka comparison
- `SKILLS-USED.md` — istemal honay walay tools/skills
- `SKILLS-APPLIED.md` — har skill/MCP ka verdict: kahan implement hui ya kyun nahi
- `manifest.webmanifest` + `sw.js` — PWA install aur offline cache
- `mcp.json` — MCP server config template (API key apni local copy mein
  daalni hai, Git par kabhi nahi)
- `LICENSE` — MIT, Asad Farooq

## Baqi kaam

- BulkPublish free account bana kar accounts OAuth se connect karna,
  phir MCP se seedha publish/schedule hoga (tab tak copy-paste hai;
  free plan par roz 1 post ki had hai)
- GitHub Pages on karke website + tool live karna
- Optional backend live karna ho to Render/Fly deploy (BACKEND.md);
  tool is ke baghair bhi poora chalta hai
- Agent teams ko aik aik karke asal automation mein badalna
  (PRODUCT.md roadmap aur AGENTS.md dekho)

## Design System

UI/UX Pro Max + Unslop par bana proper design system: [DESIGN-SYSTEM.md](DESIGN-SYSTEM.md), tokens [design-tokens.css](design-tokens.css). Tool aur website dono yehi tokens use karte hain.
