# OmniSocial — Changelog

## Nayi requirements redesign — 2026-12-12

- REQUIREMENTS.md mein nayi requirements (16-21): saaray connections aik
  baar, disconnect marzi se, team roles, har platform live preview,
  dynamic/interactive, design/zuban usool, backend/MCP
- Connect section 19 platforms ke hisaab se: search, haal ka filter
  (connected / dobara connect / baqi), count, dobara-connect walay pehle,
  desktop par do column, khali haal saaf
- Dashboard best-times rail: connected platforms pehle, 7 dikhte hain,
  baqi aik click par, 19 rows ki lambi rail khatam
- Preview tabs: active platform khud nazar mein aa jata hai, kinare par
  halka fade taake pata chale aagay aur hain
- Team: invite accept wala hissa band details mein, main kaam (invite,
  members) pehle nazar ata hai
- Jo theek tha waisa rakha: composer, queue, calendar, website

## Har platform ka analytics — 2026-12-12

- Analytics section naya: saaray 19 platforms ke KPI cards (followers,
  reach, engagement, posts, growth, chhota graph), card dabao to tafseel
  chart, sab platforms ka muqabla table
- Range filter: 7 din, 30 din, sab. CSV export
- Record mein engagement aur posts bhi, puranay record waisay hi chaltay hain
- Backend: `/api/analytics/summary`, platform/days filter, CSV endpoint,
  live-data hook `/api/analytics/refresh`
- Sach: live number MCP/BulkPublish connect honay ke baad ayega, abhi
  manual record aur backend stats hi asal number hai

## Pro UX, clean wala — 2026-12-12

- Designer soch: roz ka flow (Dashboard, Post, Queue, Calendar) sab se
  qareeb, baqi menu mein. Har post par sirf Copy, Edit, Status; baqi
  action "Aur" menu mein, screen messy nahi
- Pehli baar 3 qadam onboarding (connect, pehli post, schedule),
  skip ho sakta hai, ho jaye to khud ghayab
- Command palette Ctrl+K: section, post, account, brand, action search
- Composer: platform chips (aam 7 pehle, saaray aik click par), hashtag
  set aik click par, best time suggestion, draft save indicator,
  character ring, photo link ka asal preview
- Queue: din ke hisaab se group (Aaj, Kal, date), status chips counts
  ke saath, bulk select aur bulk action (ready/posted/draft/copy/delete)
- Calendar: hafta aur mahina view, aaj highlight, khali din par click
  se usi date ki post
- Khali states mein agla qadam button, backend load par skeleton,
  error par retry button
- Mobile: bottom nav (Dashboard, Post, Queue, Calendar, Aur),
  composer bara aur action button angoothay ke paas
- Website: sticky nav, scroll par section highlight, demo asal
  clickable (status, calendar din, follow-up)

## Complete platform recheck — 2026-12-12

- Git se dobara recheck: 19 platforms, live preview, connect/disconnect,
  team roles, dynamic UX, backend, MCP, design 100 aur SEO 292 checklist
- Docs ke counts theek: 45 endpoints, 35 tests; BACKEND.md mein
  connections aur workspaces endpoints ki list add
- COMPLETE-REPORT.md: kul counts, verify, fix aur Asad ke sirf steps

## Fix batch D — 2026-12-12

- Design tokens saaf: dead tokens hataye, `--radius-control`,
  `--color-border-control` (gehra, 3:1 se oopar), `--color-placeholder`,
  selection rang contrast ke saath (4.8:1 dark / 7.1:1 light), body
  line-height token se, coarse pointer par control/nav height 44px,
  reduced-motion central (animation + pseudo-elements samait)
- Service worker v2: sirf ok jawab cache, offline navigation fallback,
  backend API cache band, duplicate shell entries hatayi
- Manifest: maskable icons, id, categories, shortcuts (Post likho/Queue/Calendar)
- `LICENSE` MIT (Asad Farooq) add hua
- Docs sach par aye: backend optional hai, publish abhi copy-paste hai,
  counts theek (32 endpoints, 9 tests)

## Skills pass — 2026-12-12

- Saari Git skills/MCP check karke relevant implement ki, tafseel
  SKILLS-APPLIED.md mein (jo relevant nahi, wajah ke saath)
- Light theme toggle, PWA install + offline, delete Undo, inline
  validation, composer draft autosave, hash deep links
- Data safety: kharab localStorage sanitize, storage full par saaf
  message, clipboard fallback, local date fix, calendar fix
- OG image PNG 1200x630, Twitter large card, schema featureList


## Final sweep — 2026-12-12

- Security: mukammal XSS escape, safe links (sirf http/https), import
  validation aur sanitization, CSP + referrer meta, SECURITY.md
- Accessibility: aria-labels, toast aria-live
- privacy.html page, footer aur sitemap mein link, schema sameAs
- FINAL-REPORT.md: poora sweep aur baqi Asad ke steps

## Competitor research ke baad behtariyan — 2026-12-12

10 competitors (Buffer, Later, Hootsuite, Metricool, SocialBee, Publer,
Postiz, Upload-Post, BulkPublish, PostFast) ki websites parh kar
`COMPETITORS.md` banaya: har aik ki taqat, kamzori, qeemat, aur OmniSocial
kahan jeet sakta hai. Jo seekha, wo tool mein asal mein laga diya:

- Bulk schedule: bohat si posts paste karo, har line aik post
  (date | platform | caption), queue mein aa jati hain
- Evergreen recycle: post har 7/14/30 din baad dobara chal sakti hai,
  posted honay par agli copy khud draft mein lag jati hai
- Approval status: draft → review → ready → posted
- Pehla comment: hashtags ke liye alag jagah, copy mein saath ata hai
- Best time button: platform ke hisaab se acha waqt aik click par
- Calendar: mahina aagay peeche, din par click karke us date ki post
- Link in bio list: links banao, copy karo (Library mein)
- Analytics growth: pichlay record se followers ka farq nazar ata hai
- Website par qeemat ka sach wala muqabla likha, kamzoriyan samait

## Ready Product Pack — 2026-12-12

Website aur SMM tool ke ilawa product ko ready karnay wala saara samaan:

- `PRODUCT.md` — product overview, kis ke liye hai, features, pricing
  (free), roadmap
- `ONBOARDING.md` — naye user ke liye step-by-step guide: account
  connect, pehli post, schedule, outreach, analytics
- `MCP-CONNECT.md` — BulkPublish MCP connect ka poora flow: free account,
  OAuth se saaray platforms connect, API key local `mcp.json` mein
  (Git mein kabhi nahi), Muse/Antigravity mein add, test commands
- Tool mein naya **Connect Accounts** section: har platform ka card,
  BulkPublish par connect button, connected/not checklist jo
  localStorage (`sm-connected`) mein save hoti hai
- `CHANGELOG.md` — ye file
- README final update: product, website, tool, MCP aur onboarding links

## Website — 2026-12-12

- `website/index.html` — landing page: hero, platforms, 8 features,
  5 AI agent teams, MCP integration ke steps, free pricing, 6 FAQ, footer
- Dark VIP design: kala background, violet accent, mobile responsive
- SEO: title, meta description, keywords, og + Twitter tags, favicon
- Website se tool ka link nav, hero, pricing aur footer mein
- GitHub Pages par live karnay ke steps README mein

## v2 — 2026-12-12

- Dark VIP design system: kala background (#0b0b10), violet accent
  (#8b5cf6), left sidebar navigation, mobile responsive
- Dashboard: kul posts / ready / drafts / outreach brands stats, agli
  posts, Pakistan ke best post times
- Composer: platform/date/time/status, media link, har platform ki
  character limit warning (X 280, Threads 500, Instagram 2200,
  LinkedIn 3000), caption templates click par composer mein,
  "Sab Platforms Ke Liye Copy"
- Queue: search, status filter, edit, duplicate, copy, status cycle
  (draft → ready → posted), delete
- Visual calendar: mahina view, aaj highlight, post chips, weekly plan
- Accounts: 10 accounts rang walay platform dots ke saath, notes save
- Outreach module: brand add, kis account se, status
  sent/followup/replied, day 3+ aur day 7+ follow-up due warnings
- Agents section: 5 AI agent teams ke cards, poora plan `AGENTS.md` mein
  (Market Research, Growth Planner, Creative Studio, Meta Ads, Outreach)
- Analytics: followers/reach record aur bar graph
- Library: hashtag bank, AI prompt bank, export/import backup
  (v1 ka export/import bug fix, functions ab kaam karte hain)
- Data localStorage mein: `sm-notes`, `sm-posts`, `sm-stats`,
  `sm-outreach`
- `MCP-SETUP.md`, `SKILLS-USED.md` aur `mcp.json` add hue

## v1 — 2026-12-12

- Pehla version: aik hi `index.html`, light theme
- Account cards: Instagram ke 4 accounts, LinkedIn, Facebook, YouTube,
  TikTok, X, Threads — aik click mein open
- Post queue/calendar: caption, date, status (draft/ready/posted),
  copy karke platform par paste
- Hashtag bank: video editing, design, Pixel2Tech, AI video, freelance
- Caption templates, best post times, weekly content plan
- Manual analytics tracker aur AI prompt bank
- Data browser ke localStorage mein, koi server/login nahi

## Backend — 2026-12-12 (entry baad mein add hui, is liye aakhir mein hai)
- Node.js + Express API `backend/` mein: auth (scrypt + JWT), posts/accounts/
  outreach/analytics/library/bio-links CRUD, sync, publish queue
- SQLite database (node:sqlite), schema migrations ke saath
- Scheduler worker: ready posts waqt par queue mein, BulkPublish hook
  (key na ho to copy-paste mode)
- MCP server: 9 tools (posts, accounts, outreach, analytics, queue)
- Tool mein optional backend mode: Library se login aur sync,
  na ho to localStorage pehle ki tarah
- 9 API tests pass (32 endpoints), deploy guide BACKEND.md mein

## Dynamic / interactive pass
- Tool: live search har section mein (queue, accounts, outreach, analytics, library),
  queue mein status/platform filter aur sort (mera order, date, nayi, platform, status)
- Queue drag-drop order save hota hai, keyboard ke liye Upar/Neeche button bhi
- Calendar par post drag karke date badalti hai, undo ke saath
- Composer live preview: Instagram, LinkedIn, X, Threads tabs, limit katne ki jagah
  saaf dikhti hai, media aur pehla comment bhi preview mein
- Dashboard: followers chart, follow-up due list, har minute khud refresh
- Sidebar counts live, backend sync indicator (local, busy, login, error)
- Keyboard shortcuts: n nayi post, / search, d/q/c/o/a/l sections, t theme, ? list
- Analytics record delete par undo
- Website: demo tabs (Queue, Calendar, Outreach), composer try-it preview,
  pricing mahina/saal toggle ke saath muqabla table, FAQ aik waqt mein aik khulta hai,
  halka section reveal, reduced-motion par band

## Connect aik baar + Team
- Social connections backend mein save: BulkPublish provider reference ya
  AES-256-GCM encrypted token, expiry check aur refresh hook, fail ho to
  sirf usi account par reconnect
- Har account par Disconnect button, confirm ke saath, token foran delete
- Team workspaces: email invite (token hash save), roles owner/admin/
  editor/viewer, member list, role badalna, hatana
- Approval flow: editor draft/review, admin/owner ready approve kare
- Audit log: connect/disconnect/invite/role/approve sab likha jata hai
- Backend tests 18/18 pass
