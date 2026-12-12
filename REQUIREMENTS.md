# OmniSocial — Requirements

## Maqsad
Asad ke 10 social accounts (4 Instagram, LinkedIn, Facebook, YouTube, TikTok, X, Threads)
aik jagah manage karna: post likhna, schedule, approval, publish, brand outreach ka
follow-up hisaab, aur growth numbers. Free, koi login lazmi nahi, data pehle browser
mein, backend optional.

## User
- Asad Farooq, video editor/designer, Lahore, Pixel2Tech chalata hai.
- Roz ka kaam: content post karna, 20 brands ko outreach (10+10 dono Instagram se).
- Mobile aur desktop dono par istemal.

## Flows A-to-Z

### 1. Post banana
Composer kholo → caption likho (character count + limit bar platform ke hisaab se) →
platform, date, time, status (draft/review/ready/posted), media link, pehla comment,
recycle chuno → "Queue mein daalo". Khali caption, limit se zyada, ghalat media link,
ready baghair date — sab par saaf error, post nahi banti. Duplicate caption par confirm.
Draft likhtay hue auto-save hota hai, page band ho jaye to wapis milta hai.
Template click karne se caption bhar jata hai aur draft save hota hai.

### 2. Schedule aur calendar
Ready post ki date/time lazmi. Calendar mahina dikhata hai, aaj highlight, din par click
se us date ki post banti hai, best-time button platform ka acha waqt lagata hai
(aaj ka waqt guzar gaya ho to kal). Haftay ka plan neeche dikhta hai.

### 3. Approval
Status flow: draft → review (client ko dikhana) → ready → posted. Queue mein
"Status badlo" se agla status, search aur status filter dono kaam karte hain.
Date guzar jaye aur posted na ho to "Date guzar gayi" warning.

### 4. Publish (copy)
Copy button caption + pehla comment copy karta hai. "Sab platforms ke liye copy" har
platform ki limit ke hisaab se kata hua version deta hai. Seedha publish MCP
(BulkPublish) connect honay par, warna copy-paste — website par sach likha hai.

### 5. Bulk
Har line aik post. `2026-12-20 | Instagram | caption` wali line ready ban kar calendar
par lagti hai, baghair date wali draft. Ghalat platform/date/limit wali line skip,
count ke saath report.

### 6. Recycle (evergreen)
Post har 7/14/30 din baad dobara: posted honay par agli copy draft mein khud lagti hai
(composer se seedha posted karo ya status badal kar, dono tareeqay). "Phir chalao"
button manual copy banata hai. Backend scheduler bhi yehi karta hai.

### 7. Accounts aur connect
10 accounts list, har aik ka note likhtay hi save, "Kholo" link asal profile par.
Connect section: 7 platforms, BulkPublish par OAuth connect, yahan tick se hisaab,
summary count nav mein bhi. Password kabhi tool mein nahi.

### 8. Outreach follow-up
Brand add karo (kis account se gaya), duplicate par confirm (@ ho ya na ho, aik hi
brand). Status: DM gaya → follow-up gaya → jawab aya. Day 3 par pehla follow-up due,
day 7 par doosra, dashboard aur nav mein due count. Delete par undo.

### 9. Analytics
Platform (Threads samait 7), followers, reach likho, save. Pichlay record se growth
(zyada/kam) aur bar dikhta hai. Ghalat number par error.

### 10. Library, bio links, backup
Hashtag sets aur AI prompts click par copy. Link-in-bio list: add, copy aik, copy
poori, delete undo. Export poora JSON backup download, import confirm ke baad data
badalta hai, ghalat/bari file reject, har record sanitize (XSS, ghalat date/status).
Export → import round-trip mein posts, notes, stats, outreach, connected, bio sab
wapis atay hain.

### 11. Backend login/sync (optional)
Backend address + email + password → account banao ya login (JWT, 7 din). "Data
server par bhejo" poora local data sync karta hai, "Server se data lao" confirm ke
baad server wala data lagata hai. Jo resource bheja hi nahi, wo server par delete
nahi hota. Logout button token saaf karta hai, local data rehta hai. Address https
lazmi (localhost chhor kar), 30 second timeout par saaf error. Backend band ho to
tool localStorage par pehle ki tarah chalta hai.

### 12. Backend API aur scheduler
31 endpoints: auth 3, 6 resources CRUD 24, health, due, queue, sync GET/POST.
Validation har field par (date asal calendar date, time HH:MM, URL sirf http/https,
status enum, khali platform/text reject). Rate limit, CORS allowlist, security
headers, prepared statements. Scheduler har minute due ready posts publish queue
mein: BulkPublish key ho to publish, na ho to copy-paste state, fail ho to
1 ghantay baad retry, 3 fail ke baad ruk jata hai.

### 13. MCP server
9 tools: list/create/update/delete posts, accounts, outreach list/add, analytics
summary, publish queue. Ghalat status/date/media par saaf error.

### 14. Website
English landing: hero + tool ki jhalak, features, agent teams ka asal haal, MCP
steps, qeemat Rs 0 muqablay ke saath, FAQ, footer. Saaray links asal jagah jatay
hain (tool, GitHub, privacy, pixel2tech.com, anchors). Theme toggle mobile par bhi
dabta hai. SEO meta/schema/sitemap/robots/llms mojood.

### 15. Aam usool
- Har button/card/link/input ka handler asal function se milay, koi dead click nahi.
- Mobile: nav labels ke saath, touch target 40px, text katta nahi.
- AI labels nahi, mono sirf code ke liye, design tokens aik hi system.
- Koi secret repo mein nahi, API key sirf .env/local config mein.
