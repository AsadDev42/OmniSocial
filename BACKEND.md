# OmniSocial Backend

Tool default mein sirf browser mein chalta hai (localStorage). Backend
chalao to data server par save hota hai, har device se milta hai, scheduler
waqt par post publish queue mein daalta hai, aur AI ko MCP se
posts/accounts/outreach miltay hain.

Backend optional hai, lekin sach ye hai ke backend na ho to kuch feature
band rehtay hain: team/workspace aur approval flow, asal connection
status/verify, server sync, scheduler publish queue, client share link
aur backend login. Baghair backend tool localStorage par chalta hai
(post likhna, queue, calendar, outreach, analytics manual record,
copy-paste publish), lekin upar walay feature nahi chaltay.
Publish khud backend bhi nahi karta: BulkPublish key ho to koshish hoti
hai, na ho to post copy-paste queue mein jati hai (neeche tafseel hai).
Kul 70 endpoints hain (ginati neeche hai); tests ki ginati Files walay
hissay mein hai.

## Kya hai andar

- `backend/` — Node.js + Express API, sirf aik dependency (express)
- Database: SQLite, Node ke built-in `node:sqlite` se. Koi alag database
  server nahi, aik file hai: `backend/data/omnisocial.db`
- Auth: register/login, password scrypt hash, JWT token (1 din)
- Scheduler: har minute ready posts check, waqt aa jaye to publish queue
- MCP server: `backend/mcp-server.js`, AI tools ke liye 14 tools

## Apne computer par chalana

Node 22.5 ya us se naya chahiye (node:sqlite ke liye).

```
cd backend
npm install
cp .env.example .env
```

`.env` mein `JWT_SECRET` daalo. Bananay ka tareeqa:

```
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Phir:

```
npm start        # http://localhost:3000
npm test         # 419 tests
# Server default sirf 127.0.0.1 par sunta hai. Reverse proxy ke peeche
# bahar kholna ho to HOST=0.0.0.0 jaan boojh kar lagao (Cycle 9, 269).
```

Tool kholo, Library section mein Backend wala hissa hai. Address
`http://localhost:3000`, email aur password daal kar Account banao, phir
"Data server par bhejo". Doosray device par login karke "Server se data lao".

## API endpoints (kul 70 endpoints, health alias samait 71 paths)

Ginati: auth 11 + 7 resources CRUD 28 + analytics extra 3 + baqi 6
(health, due, queue, queue retry, sync load/save) + connections 5 +
client share link 6 + team/workspaces 11 = 70. `/api/health` health ka
alias hai, is liye paths 71 hain.

Auth (11):

- `POST /api/auth/register` — account banao, token milta hai
- `GET /api/auth/export` — apna saara data (token/password kabhi nahi)
- `DELETE /api/auth/me` — account delete, body mein password lazmi
- Register band karna ho to `.env` mein `ALLOW_REGISTRATION=0`; direct token browser se default band hai (`ALLOW_DIRECT_TOKEN=1` sirf jaan boojh kar)
- `POST /api/auth/login`
- `GET /api/auth/me` — email_verified haal ke saath
- `POST /api/auth/logout` — server par token band (saaray devices)
- `POST /api/auth/change-password`
- `POST /api/auth/forgot-password` + `POST /api/auth/reset-password` —
  reset token 1 ghanta, aik dafa. Token `AUTH_WEBHOOK_URL` par jata hai
  (apna email service lagao), API jawab mein kabhi nahi ata. Sach:
  `AUTH_WEBHOOK_URL` laga hi na ho to jhoota "bhej diya" nahi ata, 503
  par saaf jawab ata hai ke email service lagi nahi, owner se rabta karo
  ya owner server par `reset-password` CLI chalaye. Ye jawab sab ko aik
  jaisa hai, email hai ya nahi ye leak nahi hota. Webhook laga ho aur
  bhejna fail ho to server log mein ata hai aur jawab mein ishara hai ke
  email na aye to service ka masla ho sakta hai
- `POST /api/auth/verify-email` + `POST /api/auth/resend-verify` —
  register par verify token webhook se jata hai, 24 ghantay mein expire.
  Email service na ho to register/resend jawab mein saaf ata hai ke
  verify email nahi jayegi (resend par 503, webhook fail par 502)

Har resource par 4 (list, create, update, delete), kul 7 resources = 28:

- `/api/posts` — platform, text, comment, media, date, time, status, recycle, result_reach/saves/clicks
- `/api/accounts` — platform, handle, note, connected
- `/api/outreach` — brand, from_account, date, status
- `/api/analytics` — date, platform, followers, reach, engagement, posts_count, source
  - `GET /api/analytics?platform=Instagram&days=30` — platform/range filter (days 7, 30, 90, 365, all)
  - `GET /api/analytics/summary?days=30` — har platform+account ka haal: latest, growth, engagement %, series, totals.
    Sach: summary `live: false` kehti hai, env set ho to sirf
    `configured: true` ata hai. Live tab hai jab refresh asal mein kamyab ho
  - `GET /api/analytics/export.csv?platform=&days=` — CSV download
  - `POST /api/analytics/refresh` — live data hook. Sach: live number tab ayega jab social
    accounts MCP/BulkPublish se connect hon aur `.env` mein `ANALYTICS_API_URL` +
    `ANALYTICS_API_KEY` ho. Source ka jawab: `{platforms:[{platform,followers,reach,engagement,posts_count}]}`.
    Connect na ho to `not_connected` jawab ata hai, jhoota number nahi banta
- `/api/library` — kind (hashtag/prompt/template/note/media), name, content
- `/api/bio-links` — name, url, sort
- `/api/inbox` — unified inbox: platform, account, sender, message, reply, status (new/read/replied/closed)

Baqi (6):

- `GET /health` — database check ke saath (`/api/health` puranay tool ke liye alias hai)
- `GET /api/posts/due` — ready posts jin ka waqt aa gaya
- `GET /api/queue` — publish queue ka haal
- `POST /api/queue/:postId/retry` — fail hui ready post dobara publish line mein
- `GET /api/sync` aur `POST /api/sync` — poora data aik saath load/save.
  Sach: server par data pehle se ho to push ke saath `base_version`
  lazmi hai (pull se maujooda `sync_version` lo). Baghair base push,
  khali array samait, 409 `base_version_required` deti hai aur kuch
  save/delete nahi hota. Sirf bilkul khali server par pehli push
  baghair base chalti hai
  (frontend yehi use karta hai). Account ka `platform` asal platform naam hai
  (maslan `Instagram`), pehchan `handle` se alag hoti hai, is liye 4 Instagram
  accounts alag save hotay hain. Post ka `sort_order`, outreach ke saaray
  status (`sent/followup/followup2/replied/closed`) + `status_date` +
  `status_dates` history, aur bio/library ka `sort` bhi sync mein jata hai

Connections (5) — aik baar connect, marzi se disconnect (CONNECT-TEAM.md):

- `GET /api/connections` — saaray connected accounts aur status
- `POST /api/connections/start` aur `POST /api/connections/complete` —
  OAuth connect flow. Complete par provider verify confirm kare tabhi
  connected lagta hai, warna pending + 409. Token encrypted save,
  jawab mein kabhi nahi ata
- `POST /api/connections/:id/refresh` — token refresh. Shart: refresh
  token hamaray paas ho (direct token mode) aur refresh endpoint set ho.
  BulkPublish mode mein token/expiry provider ke paas hai, refresh nahi
  hota aur jawab mein ye saaf ata hai, jhooti "valid hai" tasalli nahi
- `DELETE /api/connections/:id` — disconnect, token foran delete

Client share link (6):

- `POST /api/posts/:id/share` — sirf dekhne wala link banao (token aik dafa
  milta hai, database mein hash hai, 14 din mein expire)
- `GET /api/share-links` — owner ko apnay linkon ki list: active/revoked,
  comment/approve/changes ginati, aakhri comment ka waqt (token kabhi nahi).
  Team post ke link workspace admin/owner ko bhi dikhtay hain
- `GET /api/share-links/:id/comments` — us link par aye comment/faislay
  (sirf link bananay wala ya team admin/owner)
- `GET /api/share/:token` — public, sirf post aur comments, login nahi
- `POST /api/share/:token/comment` — client comment/approve/changes
- `DELETE /api/share/:id` — link band karo (revoke)

Team / workspaces (11):

- `POST /api/workspaces`, `GET /api/workspaces`
- `PUT /api/workspaces/:id` — naam badalna (owner)
- `DELETE /api/workspaces/:id` — workspace delete (owner)
- `POST /api/workspaces/:id/leave` — workspace chhorna; owner jaye to
  `owner_id` baqi owner par chala jata hai
- `POST /api/workspaces/:id/invite`, `POST /api/workspaces/:id/accept`
- `GET /api/workspaces/:id/members`
- `PUT /api/workspaces/:id/members/:memberId` — role badalna
- `DELETE /api/workspaces/:id/members/:memberId` — member hatana
- `GET /api/workspaces/:id/audit` — audit log

Team sharing ka sach: workspace mein sirf posts aur social connections
share hotay hain. Outreach, analytics, inbox, accounts, library aur
bio-links har user ke personal hain, team ko nahi dikhtay. API jawab
mein `sharing` field aur resource list par `scope: personal` ye saaf
batata hai.

Har API call par `Authorization: Bearer <token>` lazmi hai, health aur
auth ke ilawa.

Connect confirm (sach wala usool): sirf OK dabane se Connected nahi lagta.
Ya direct token aye, ya provider ka verify endpoint
(`BULKPUBLISH_VERIFY_URL` / `UPLOAD_POST_VERIFY_URL`) server se confirm
kare ke account asal mein connect hai. Dono na hon to connection pending
rehta hai aur API 409 deta hai. Har account ki alag connection row hai,
chaaron Instagram accounts bhi. Invite token 7 din mein expire hota hai,
connect state 30 minute mein.

## Scheduler aur publish

Har minute scheduler dekhta hai: ready post ka date/time guzar gaya ho to
publish queue mein daal deta hai.

- `.env` mein `BULKPUBLISH_API_KEY` ho to BulkPublish se publish ki koshish
  hoti hai. Publish ho jaye to post `posted` ho jati hai, recycle wali post
  ki agli copy draft mein lag jati hai (workspace aur author wahi rehta hai).
  `BULKPUBLISH_OWNER_USER_ID` lazmi set karo: set na ho to scheduler
  fail-closed hai, koi post key se publish nahi hoti (sab copy-paste).
  Set ho to sirf us owner ya us ke workspace ki posts publish hongi, aur
  publish se pehle check hota hai ke post ka chuna hua account asal mein
  connected hai. Connected na ho to post copy-paste mein rehti hai, wajah
  queue mein likhi ati hai
- Key na ho to post `copy_paste` state mein jati hai. Matlab waqt aa gaya
  hai, caption copy karke khud laga do. Queue `GET /api/queue` par dikhti hai.

BulkPublish contract 2026-12-12 ko docs se confirm hai
(bulkpublish.com/integrations/mcp-server, @bulkpublish/mcp-server
README, schedule-post skill): hosted MCP
`https://mcp.bulkpublish.com/mcp` Streamable HTTP hai,
`Authorization: Bearer bp_...` key chalti hai. Publish flow:
`list_channels` se asal `channelId`, media ho to `upload_media`
phir `mediaFileIds`, `create_post` draft (`content`,
`channels: [{channelId, platform}]`, `timezone`,
`platformSpecific._firstComment`, `postFormat`/`postTypeOverrides`),
phir `publish_post {postId}`. Purane andaza field (`text`, `account`,
`external_account_id`, `post_type`, `first_comment`, `media`,
`scheduled_at`, `publish_immediately`, `idempotency_key`) docs mein
nahi thay, hata diye gaye hain. Facebook Group, WhatsApp Business aur
Reddit BulkPublish ki platform list mein nahi hain, wo copy-paste
rehtay hain. Mustaqbil ki post provider par schedule nahi hoti,
scheduler due honay par bhejta hai. Mock MCP par poora flow test hai
(`backend/test/bulkpublish-mock.test.js`, 13 tests).
Sach jo ab bhi baqi hai (Issue 70, asal account chahiye):
`list_channels` ke jawab mein handle walay field ka naam,
create/publish jawab ki exact shakl, aur initialize handshake lazmi
hai ya nahi — ye asal connect par confirm hoga. Tab tak jawab ki
jaanch sakht hai: publish ki saaf tasdeeq na ho to post published
kabhi nahi mani jati, provider post id queue detail mein save hota hai.

## MCP server (AI ke liye)

```
cd backend
node mcp-server.js
```

Muse / Antigravity / Cursor ki MCP config mein:

```json
{
  "mcpServers": {
    "omnisocial": {
      "command": "node",
      "args": ["/path/to/OmniSocial/backend/mcp-server.js"],
      "env": { "OMNI_USER_ID": "1" }
    }
  }
}
```

Tools (kul 14): `list_posts`, `create_post`, `update_post_status`,
`delete_post`, `list_accounts`, `list_outreach`, `add_outreach`,
`analytics_summary`, `list_workspaces`, `list_connections`,
`list_team_members`, `list_inbox`, `update_post_result`, `publish_queue`.
`list_accounts` asal connections se ata hai (har account alag row).
Workspace post par approval rule MCP par bhi lagta hai: editor sirf
draft/review, ready admin/owner karega.
`OMNI_USER_ID` wala user na milay to MCP saaf error de kar band ho jata hai,
khud owner nahi banata. Pehli setup ke liye jaan boojh kar
`OMNI_CREATE_USER=1` lagana parta hai.

Phir AI se bolo: "kal 9 baje Instagram ke liye ready post bana do" — post
seedha database mein jayegi, scheduler waqt par utha lega.

## Security

- Password scrypt hash, kabhi plain nahi
- JWT HS256, secret sirf `.env` mein, code mein koi secret nahi
- Har query prepared statement, SQL injection band
- Input validation har field par, `javascript:` walay link reject
- Rate limit: auth par 20/15 minute, API par 300/minute per IP
- Security headers, CORS sirf allowlist origins (`CORS_ORIGINS` env)
- `.env` aur database file `.gitignore` mein, Git mein kabhi nahi jatay

## Live karna (free options)

Asad ke steps sirf ye hain: account banana, repo connect karna, env vars
daalna. Code tayyar hai.

### Render (sab se asaan, free)

1. render.com par free account, GitHub se connect
2. New Web Service, repo `AsadDev42/OmniSocial`, Root Directory `backend`
3. Build: `npm install`, Start: `npm start`
4. Environment mein `JWT_SECRET` (lambi random string) aur
   `CORS_ORIGINS=https://asaddev42.github.io` daalo
5. Deploy. Address milega, maslan `https://omnisocial.onrender.com`
6. Tool ki Library mein wo address daal kar login/sync karo

Note: Render free par disk temporary hai, restart par SQLite file ur sakti
hai. Data ka backup tool se export karte rehna, ya neechay wala rasta lo.

### Railway / Fly.io

Dono par repo connect karke `backend` folder deploy hota hai, env vars wohi.
Fly par volume lag sakta hai, phir SQLite file mehfooz rehti hai:
`DATABASE_PATH=/data/omnisocial.db` set karo aur volume `/data` par lagao.

### Vercel

Vercel serverless hai, SQLite file wahan nahi tikti. Vercel par sirf
website/tool rakho, backend Render/Fly par. Ya database Turso (free SQLite
cloud) par le jao, phir code mein sirf db wala hissa badlega.

### Firebase wala rasta

Flow-sync ki tarah Google Cloud/Firebase bhi ho sakta hai: Cloud Functions
par yehi Express app, Firestore database ki jagah. Ye alag kaam hai, jab
chaho to karenge. Abhi ke liye SQLite wala backend sab se halka aur free hai.

## Files

- `backend/src/server.js` — entry, .env load, scheduler start
- `backend/src/app.js` — saaray endpoints, security, validation
- `backend/src/db.js` — SQLite schema aur migrations
- `backend/src/auth.js` — scrypt + JWT
- `backend/src/scheduler.js` — publish queue worker
- `backend/mcp-server.js` — MCP tools
- `backend/test/` — api, connect-team, analytics, cycle3, cycle4, cycle5, cycle6, cycle7, cycle8, cycle9, cycle10, user100, cycle11, cycle12, cycle13, cycle14, cycle15, cycle16, cycle17, cycle18, cycle19, cycle20, cycle21, cycle22, cycle23, cycle24, cycle25, cycle26, cycle27, cycle28, cycle29, cycle30, cycle31, cycle32, cycle33, cycle34, cycle35, cycle36, cycle37, cycle38, cycle39, cycle40, sach-fixes, bulkpublish-mock aur scan-fix tests, kul 419 tests, `npm test`
- `backend/.env.example` — saaray env vars ki list
