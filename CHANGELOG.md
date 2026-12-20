# OmniSocial — Changelog

## 2026-12-20: Cleaner actions, drag reorder, competitor cards, one account picker

- Inbox thread: "Mark as done" (or "Reopen") sits at the top, the platform link
  is gone from the footer, reactions show an emoji, alignment is tidied.
- Queue cards: one Edit button and a three-dot menu (Copy caption, Change status,
  Duplicate, Recycle, Add results, Share, Move up/down, Delete). The up/down
  arrows are gone; the handle drags the card, which follows the pointer while the
  others slide aside. Outreach, Bio links and Media links use the same menu.
- Competitors: Top 5 are cards with an "Add another competitor" card at the end;
  Mixed content shows sample carousel and video cards until accounts connect.
- Write a post: one "Post to" picker; the account for the main platform is chosen
  inside it and shown on each selected chip. The separate account field is gone.
- Contacts, Campaigns, Sites and WhatsApp use one vertical spacing rhythm.

## 2026-12-20: Seen and status logic, inline account, correct platform links

- Status now reads Unread, Seen, Replied, Closed (same stored values). In the
  chat they are four one-tap buttons plus "Mark unread"; opening marks Seen,
  saving a reply marks Replied, removing it goes back to Seen. "Mark all
  seen" (per platform filter, with undo) sits in both toolbars. Lists show
  the newest first.
- The account that received a message is changed inline from a menu in the
  chat header; the popup is gone.
- "Open in platform" is per kind: DMs go to the platform's message inbox,
  comments to where that platform shows comments or notifications. "Copy and
  open" saves the reply, copies it and opens the right page in one click.
- `sw.js` cache `omnisocial-v84`.

## 2026-12-20: Inbox rows open as a chat

- Messages and Comments rows are compact (sender, platform, status, two-line
  preview, "Today" / "Yesterday" dates). A click opens the conversation: the
  message as a bubble, your saved reply as a bubble, a reply box
  ("Save and copy"), a status menu, Open in platform, Change account and
  Delete. Opening a new message marks it Read. Back returns to the list.
- Comments get a "React" row with the reactions that platform really has
  (Facebook 7, LinkedIn 6, YouTube Like/Dislike/Heart, Pinterest 5, Reddit
  up/down; Instagram, TikTok, X, Threads, Bluesky a single Like). Platforms
  without reactions show none. The choice is saved and shown on the row.
- `sanitizeInbox` keeps `reaction`. Starter comments carry a few reactions.
- `sw.js` cache `omnisocial-v83`.

## 2026-12-20: Messages and Comments as two platform inboxes

- Messages shows direct messages only; Comments is its own page for comments
  on your posts. Both have a platform rail (icon, name, unread count) that
  filters the list to one platform; on phones it becomes a scrolling icon
  strip. Reply, Change status, Open in platform, Change account and Delete are
  unchanged and appear on every row.
- Comment rows show the post they were left on. The starter data now has DMs
  and platform-specific comments for Instagram, TikTok, YouTube, LinkedIn,
  Facebook and X.
- Fixed `sanitizeInbox` dropping `kind`, which made every logged comment turn
  into a message after a reload; it now keeps `kind` and the post title.
- Notifications for new comments open Comments instead of Messages.
- `sw.js` cache `omnisocial-v82`.

## 2026-12-20: Starter workspace, live-style WhatsApp inbox, assistant history rail

- `demo-data.js` (new, loaded before `app.js`) fills an empty workspace with
  a starter set: 18 posts, 8 messages, 7 brand outreach rows, 56 analytics
  records across 7 accounts, 5 competitors, 6 WhatsApp conversations, 7
  contacts, 3 ad campaigns, 3 sites and funnels, library items, ideas, and 3
  assistant chats. It only runs when every data store is empty and no backend
  login exists, never overwrites records you added, and writes a manifest so
  Settings, Starter data, removes exactly what it added. `?demo=0` turns it
  off, `?demo=reset` clears it, `?demo=1` forces it.
- WhatsApp inbox opens straight into conversations and no longer talks about
  practice or test modes; the copy says where replies are saved and what
  connecting WhatsApp Business changes. Removed matching "fictional" wording
  from Contacts, Campaigns and Sites.
- AI assistant: chat history is a left rail under "New chat" on wide screens
  (phones keep the compact top bar).
- Composer "Post to" dropdown: icon, name and handle share one aligned grid,
  "Main" is a quiet pill, one scroll area, hint pinned at the bottom.
- Fixed `analyticsSource is not defined` in `competitors.js`, which threw as
  soon as any analytics record existed.
- `sw.js` cache `omnisocial-v81`; `demo-data.js` is precached.

## 2026-12-20: WhatsApp inbox, Contacts CRM and Campaigns are back

- `index.html` loads `modules.css`, `whatsapp-inbox.js`, `contacts-crm.js` and
  `campaigns-ai.js`. The WhatsApp page mounts the shared inbox (with local
  practice mode) and keeps the companion service setup. Contacts and
  Campaigns & AI have their own sections and nav rows; the nav rows and the
  mobile "More" entries are built in `app.js` to stay under the 70,000-byte
  `index.html` budget.
- Restored `cleanWaUrl`, `saveWhatsAppUrl` and `checkWhatsApp` with their
  `ACTIONS` entries (the companion check calls `/ready`). Removed the stub
  `whatsappConnect` action.
- Backup export and import include the module data (`sm-contacts`,
  `sm-campaigns`, `sm-sites`, `sm-competitors`, `sm-wa-*` and others) with
  validation on import. The inbox reads team members from `sm-assignees`.
- `sw.js` cache `omnisocial-v74`; the draw.io architecture diagram agrees.
- `platform-modules.test.js` now lists wired and pending modules separately
  (`WIRED_*` / `PENDING_*`); pending modules are asserted to stay unloaded
  until they are moved to the wired list. No test was removed or skipped.
- Sites & Funnels (`sites-funnels.js`, `site-preview.css`) is wired the same way (nav row, section, SW cache `v75`).
- Comments is a separate page again (`#s-comments`, built in `app.js`) with `meta-inbox.js`, `yt-comments.js` and `listening.js`; the app now defines `window.OmniAppHooks` (minimal bridge) and `currentSection`. The Comments nav row opens it; the manual comment log stays under Messages. SW cache `v76`.
- Still open: composer UTM button and media studio wiring (flow-map-states
  Chunk 2 & 3 and Chunk 6), the full Competitors module (the app has a lighter page), shell chrome, public bio publish.

## 2026-12-20: backend schema restored, backend messages in English

- Commit 90c8ecd replaced `backend/src/db.js`, `scheduler.js` and
  `connect-team.js` with older versions (4,250 lines deleted, 540 added),
  which removed the `support_tickets` and `workflow_jobs` migrations while the
  rest of the backend still queried those tables. A fresh database failed
  with "no such table: support_tickets" and 592 of 796 backend tests failed.
  The three files and `backend/test` were restored from the parent of
  90c8ecd. Backend tests: 592 failures became 100 (see below).
- The 100 remaining failures were measured before any text change. Most
  assert the old service-worker cache name (`v40`) or old document counts and
  were already stale against the current frontend. Three or four are not
  text pins (`public_bio` migration order, an LLM provider key check) and
  are open.
- User-facing backend messages (API errors, scheduler and team notes,
  console and CLI output) were translated from Roman Urdu to English.
  WhatsApp bot replies to customers stay in Roman Urdu on purpose.
- `UX-SKILL.md` was translated to English. `DESIGN-SYSTEM.md` no longer
  pins a cache version and now lists the breakpoints that the shipped CSS
  actually uses (section 4.3a).
- The earlier "Cycle 42" entry in this file described a rewrite of
  `app.css` with layout tokens. That rewrite is not in the files on `main`,
  so the entry was removed.

## 2026-12-20 — calmer design, one-click platforms, UI fixes

- Analytics now starts with your own posting: posted, scheduled and draft
  counts, a posts-per-day (or per-week) chart, posts by platform, your most
  active weekday and posting streak, counted from the queue. The 37 empty
  "Add numbers" platform cards are gone; only platforms with numbers get a
  card, and the report and print include the posting summary.
- Analytics shows labelled demo numbers (Instagram, LinkedIn, YouTube over five weeks) until you log your own, so the dashboard is never an empty page. The first saved record replaces the demo; Exit preview and Preview with sample numbers switch it by hand. Nothing demo is saved or exported.
- Accounts is a summary plus one compact list instead of 22 large cards: four tiles (accounts, connected, not connected, need a handle), a single Add accounts button, one row per account with a quiet status dot, an always-editable note and Open, Edit and Delete. The Connect a platform tab has the same tiles with a progress bar and a compact list grouped by status with outline Connect buttons.
- Accounts now groups by real connection status (Connected, Needs reconnecting, Not connected yet) so connected accounts come first. A Connect account button opens a pop-up: pick a platform, see how it really connects, then connect an existing handle or add a new one and connect it. Clicking any account opens a pop-up with its status and Connect or Reconnect, Disconnect, Edit details, Open profile and Delete. Each platform shows its own method (log in on the platform, paste a key or token, QR or API, or manual), what you need, three steps and what it can do (publish, messages, analytics), taken from the backend connect catalog. The pop-up is larger (720px, bottom sheet on phones).
- Accounts are now a card grid instead of a list: each card has the platform, name and handle, a status dot, the Connect or Manage button and a note box. Row Connect opens the account pop-up so the platform's connection method is shown first. Group headers are a light tint, an empty Connected group is one slim line, and the platform picker cards no longer overlap their badges.
- Accounts: the duplicate Your accounts / Connect a platform tab switch is gone (Connect account does that now). Until a real account is connected, a labelled demo view shows 10 platforms as connected, with Exit demo; nothing is saved. Account status uses the same soft pill labels as Overdue, Ready and In review.
- Command palette (Ctrl K) is grouped (Go to, Actions, then Posts, Accounts, Brands as you type), uses the sidebar's own names and icons, has one search field, key hints and a short staggered entrance. Accounts cards, KPI tiles and the connect pop-ups also animate in (opacity and transform only, off with reduced motion). sw cache v77.
- Analytics is now a real dashboard: insight line, four KPI tiles with change versus the previous period (or since the first record), a switchable trend chart (Followers, Reach, Engagement, Posts), accounts ranked by followers (click one to filter the chart), posting activity by day or week, a weekday-by-time heatmap of when you post, and Log numbers moved into a collapsible panel that opens by itself when nothing is logged yet. Range adds 90 days; exports sit under one Export menu.
- The Analytics comparison table lists only platforms with numbers, and its platform column stays pinned and readable while the numbers scroll sideways.
- The queue no longer labels an already Posted post "Overdue", and Today no
  longer says "9 posts in queue" when all nine are Posted.
- One date picker for every date field: Monday-first month grid, Today /
  Tomorrow / In a week quick picks, arrow-key movement, a bottom sheet on
  phones, replacing the browser's grey popup.
- Team members now travel in the backup file and are cleaned on import. A
  member card shows a WhatsApp link when the number has a country code. The
  Settings sign-in button has an id so the website's Sign in link lands on it.
- Restored small tools: a first-comment character counter, Discard draft in
  More actions, a queue filter by team member, Keyboard shortcuts in the profile
  card, an analytics report (Markdown, print or save as PDF) and Competitors
  Find with AI. The AI button gives you a request to copy into your own AI
  assistant and adds the list you paste back; the browser app runs no model.
- Calendar chips are 8px rounded with the time and caption readable, and the
  platform list only animates the row you just ticked.
- CI fixes: the approved wordmark is back on the app, website home, help,
  privacy and terms; `manifest-light` uses its light icons again; the 18
  channel definitions that commit 64a4794 removed are back, so the app,
  backend and public directory agree on all 37 names.
- Profile card: the avatar opens name, status, Accounts, Settings, backend
  login, Help, Privacy and Terms.
- Write a post: "Post to" is one tick-list dropdown (common platforms first);
  the live preview sits beside the caption on wide screens and under it on
  phones.
- Team members on this device: add, edit, remove, assign a post, and see
  "Assigned to" in the queue.
- Accounts: add several handles for one platform at once. Settings: theme and
  default time zone, plus a jump bar.
- Fixed list rows whose text column collapsed to one letter per line.
- `docs/product/FEATURE-GAP.md` lists the modules and controls that commit
  64a4794 unwired and what is still to port.

What changed and why:

- Sidebar count badge ("0/22") stayed on one line. About 25 overlapping `.count` rules
  were replaced with one rule set; one of them forced `white-space: normal`.
- Composer platform chip: the remove button was stretched into an oval by the global
  44px button height. It is now a 24px circle with a 44px touch area. Seven
  duplicate chip rule blocks became one.
- Dropdown lists (queue filters, timezone, post type) use Chrome's styleable select
  (`appearance: base-select`) so the open list matches the app. Other browsers keep
  their native list.
- Privacy and Terms moved from the sidebar footer to Settings, next to Help.
- Composer: the common platforms (Instagram, LinkedIn, Facebook, YouTube, TikTok, X,
  Threads) are one-click toggles under "Post to". The other platforms stay in
  "More platforms". "Account to post from" only shows when there is a real choice or
  the account is not connected, with a plain note that an unconnected post stays in
  the queue.
- One accent colour. Removed the 4px coloured strips on cards, rainbow chart bars,
  lime/pink/coral chips, coloured KPI dots and the coloured bars next to headings.
  Active navigation is a soft violet tint instead of a solid block.
- Assistant: history is a slim bar above one full-width chat. The old side column
  pushed the chat off screen at 768 and 1024 px.
- Sidebar rows are 36px with a mouse (44px on touch) so the list fits a laptop screen.
- Counters: "My accounts" shows connected accounts only (it showed all 22 saved
  placeholders next to "Connect accounts 0/22").
- Service worker cache `omnisocial-v68`.

Second pass, same day:

- Account cards were forced into two columns on phones, so Edit, Delete and Connect were
  cut off. One column now, one rule set instead of five patches. The per-platform coloured
  card borders are gone; the platform icon already carries the colour.
- Calendar: on a narrow calendar (phone, or a small window with the sidebar open) the month
  stays a seven column grid with a count per day instead of tall unreadable chips. Tap a day
  with posts to open them in the Queue; tap an empty day to write a post. The week view
  becomes a short list. The switch uses a container query on the calendar, not the screen.
- Inbox rows: the action buttons drop under the message. They used to squeeze the text into a
  one-letter column.
- One control size: inputs, selects and buttons are 44px tall with 12px corners. The old
  layers used 40, 42, 44 and 48px and four corner styles. Form rows are a grid, so labels
  and fields line up.
- Phone: one header surface (the logo bar and search bar were two coloured slabs) and a
  floating tab bar with a soft indicator; Write is always the filled action.
- Dark theme: violet text on dark surfaces uses the lighter violet; two tags reach 4.5:1.
- Live state: Today shows "Next post in 2h 10m" (refreshes every 30 seconds), nav counts
  bump once when they change, platform pills pop when picked. The bell and badge pulse are
  unchanged.
- Service worker cache `omnisocial-v69`.

Not done: the owner's own handles are still the default saved accounts in `PLATFORMS`
(`app.js`); older cycle tests depend on them.

## Cycle 42 — responsive redesign, English interface (2026-12-13)

- The whole interface is now English: app, help pages, manifests, docs and
  backend messages. The WhatsApp bot still replies to customers in Roman
  Urdu on purpose, and says so in its section.
- `app.css` was rewritten as one ordered file (base, shell, type, controls,
  surfaces, sections, overlays, utilities, responsive, accessibility) using
  layout tokens from `design-tokens.css`: sidebar width, content width,
  rail widths and page padding. Breakpoints: phone 600, compact 900, narrow
  laptop 1100, desktop 1440. Documented in DESIGN-SYSTEM.md.
- Laptop and Mac screens: content is centered with a readable maximum
  width, the dashboard and composer keep a side rail, and at 1440 and up the
  rails and the connect list get more room.
- Phone and tablet: no horizontal scroll on any section at 375 and 768. Queue
  and team rows wrap their buttons in place, the month calendar shows a dot
  per day, the stat strip stays in one row on tablets, and tap targets are
  44px on touch screens.
- Fixed a layout bug from cycle 41 where row buttons wrapped into a second
  column and pushed the page wider than the screen on phones.
- Service worker cache is now `omnisocial-v42`.

## Cycle 41 — product audit: team, WhatsApp, design (2026-12-13)

- Meri team: Team page par "Employee add karo" ka button aur form
  (naam, kaam, email, WhatsApp number, role). Roster mein role badlo,
  Badlo, Hatao (undo ke saath), "Posts dekho". Data sirf browser mein,
  backup export/import mein shamil.
- Post kisi employee ko do: composer mein "Kis employee ke paas hai",
  queue card par naam ka chip, queue mein employee ka filter. Menu se
  "Employee ko WhatsApp par bhejo" wa.me link kholta hai (number zaruri).
- WhatsApp automation: purana alag tool `whatsapp-tool/` ab repo mein
  (API, dashboard, tests, 198 pass). Tool ka section: address save,
  "Tool ka haal" check (/ready), sirf localhost se status CORS.
  Tool Node par alag chalta hai, GitHub Pages par nahi.
- Bug: queue ke har card par `/* Cycle 19 (518) */` likha aata tha, aur
  calendar ke har din, share text aur kuch rows mein bhi aise comment
  chhap rahe thay. Ab saaf.
- icon-192/512 aur og images asal mein bane (pehle 404 thay, is wajah se
  service worker install nahi hota tha). `.nojekyll` lagaya.
- Design: dark theme mein primary button off-white, violet sirf focus aur
  selection ke liye. Sab controls ka radius 8px (pill khatam), panel 14px.
  Sidebar ke counts ek line mein, mobile par roster aur touch targets 44px.
- Copy: tagline "Apne accounts, aik jagah", FAQ ka password jumla theek.
- Code-QA ke baad: share-link, outreach, bio aur preview mein bachay hue
  comment text hataye. Import ab employees ko bhi atomic save karta hai
  (fail par wapis), sirf employees wali backup file pehchani jati hai,
  aur assignments tab nahi mitti jab backup mein wo na hon. WhatsApp tool
  ka http address sirf localhost ke liye, baqi https (CSP ki wajah se).

## Final pass — BulkPublish contract + SEO audit (2026-12-12 raat)

- BulkPublish asal contract docs se confirm karke scheduler dobara
  likha: list_channels, create_post, publish_post, upload_media.
  Purana andaza payload galat tha. Mock provider se 13 test pass.
  Asal account test Asad ke connect honay ke baad hoga.
- Local SEO audit: favicon PNG, OG/Twitter card, schema, llms aur
  sitemap theek hue. SEO 292: done 102, partial 32, missing 22.
- Tests 419/419 pass.

## Dobara scan — 2026-12-12 raat

- Queue mein 200 se zyada posts par "Aur 200 dikhao" button dead
  tha (ACTIONS registry mein showMorePosts hi nahi tha), ab chalta
  hai. Registry completeness ka test bhi lag gaya hai.
- Backend address http://[::1] wala browser ki CSP rok deti thi
  (IPv6 literal CSP mein likha hi nahi ja sakta) aur wajah gumrah
  kun ati thi. Ab address khud 127.0.0.1 ban jata hai, purana save
  shuda bhi load par theek ho jata hai.
- Team invite/workspace, inbox, library set/media aur queue waqt
  walay khaanon mein Enter bhi wahi kaam karta hai jo button karta
  hai; Enter dabaye rakhne par double submit nahi hota.
- Backend: JSON ke ilawa Content-Type par saaf 415 jawab ata hai
  (pehle "platform lazmi hai" jaisa gumrah jawab ata tha), aur
  application/*+json wala data asal mein parha bhi jata hai.
- .env mein "abc\n"junk wali value mein bhi \n asal newline hai.
- Tests 419/419 (scan-fix ke 6 naye test samait).

## Cycle 40 — 2026-12-12 (aakhri cycle)

- Backend/MCP/connect: @@handle aur profile link se asal handle,
  number 1,000/12.5k, connected yes/no, tareekh 3rd Feb 2026,
  waqt noon/midnight, platform profile link, timezone
  Asia Karachi / Karachi, Pakistan, markdown/angle/quoted link,
  recycle every week/2 weeks, share 1 month/24 hours, analytics
  days week/month/quarter/year, pagination aur MCP limit ki
  aam shaklein canonical banti hain.
- Tool/website: backup/CSV/connect mein wahi handle shaklein,
  CSV pipe delimiter aur caption_text/scheduled_at header,
  bulk line 3rd Feb 2026 noon, queue search ig/fb/yt alias,
  website preview har keystroke par screen reader ko poora
  nahi sunaya jata, demo media markdown link bhi chalta hai
  (cache v40). Final report ki purani Cycle 24 wali ginati
  asal 976 issues / 974 fix par hai.
- Tests 400/400. Tafseel ISSUES-150.md Cycle 40 aur aakhir
  mein 40 cycles ki final summary hai.

## Cycle 39 — 2026-12-12

- Backend/MCP/connect: tareekh (3 Feb 2026, 3/2/2026), waqt
  (9pm, 9.00, 21h00), enum (follow-up, Bulk Publish, short),
  platform (@instagram, instagram.com, x.com), timezone
  (UTC+5, Pakistan Time), recycle (weekly, 7 days) aur share
  muddat (2 weeks) ki aam shaklein canonical banti hain.
  // wala aur port wala link asal https banta hai,
  bio link mein email/phone bhi chalta hai, analytics days
  30d/last 30 bhi chalta hai.
- Tool/website: backup/CSV mein wahi shaklein chalti hain,
  number 1,000/12.5k, hashtag ginati preview jaisi, UTM www
  walay link par bhi, backend address baghair https aur /api
  samait, queue slots 9am 1pm, bulk kal/Monday/semicolon,
  CSV doosray tools walay header, backup variant ig key aur
  media kind mehfooz, website demo ki tareekhein aaj ke
  hisaab se hain (cache v39).
- Tests 390/390. Tafseel ISSUES-150.md Cycle 39 mein hai.

## Cycle 38 — 2026-12-12

- Backend/MCP/connect: analytics summary/export par `__proto__`
  query bhi rukta hai, platform separator wali shaklein
  (Google-Business, X/Twitter, fb_page) har jagah chalti hain,
  enum/timezone/role/provider/share decision baray harf aur
  kinare walay space par canonical bantay hain, variant key
  ig/google-business bhi asal platform hai (duplicate mana hai),
  9:00 PM asal waqt aur www wala link asal https link banta hai,
  CORS preflight sirf asal route-method/header par 204 hai.
- Tool/website: CSV human header, semicolon/tab delimiter aur
  enum/timezone shaklein chalti hain, band quote ke baad junk
  poora import rokta hai, backup sanitize status/kind/source
  canonical rakhta hai, bulk line mein aam tareekh/waqt aur
  platform-first tartib chalti hai, queue slot 9:00 PM bhi
  chalta hai, website demo pressed haal screen reader ko bhi
  milta hai (cache v38).
- Tests 380/380. Tafseel ISSUES-150.md Cycle 38 mein hai.

## Cycle 37 — 2026-12-12

- Backend/MCP/connect: tool walay chhotay platform naam (ig, fb,
  yt, tt, li) aur beech walay zyada space har jagah chaltay hain,
  number/aik-harf TLD wali email mana hai (punycode chalta hai),
  `__proto__` query anjaan filter se nahi nikalta, ajeeb
  punctuation wala handle mana hai (space wala page naam, phone,
  Mastodon, Reddit, Bluesky chaltay hain), CORS preflight ghalat
  method/rastay par 204 nahi deta, status filter baray harf par
  bhi milta hai, MCP error mein lamba naam poora wapis nahi jata.
- Tool/website: colon handle tool par bhi mana hai, composer
  media asal href shakl mein save hota hai, inbox sender/account
  backend jaisi jaanch par hai, analytics 5,000 had asal naye
  record par hai, calendar had mein rehta hai, ghalat queue waqt
  saaf bataya jata hai, media duplicate normalized hai, recycle
  copy 5,000 se aagay nahi jati, band na hua CSV quote poora
  import rokta hai, backup email jaanch kar lagti hai,
  Tumblr/Bluesky kharab profile link nahi banta, website demo
  mein aaj asal din hai aur ginati/copy sach hai (cache v37).
- Tests 370/370. Tafseel ISSUES-150.md Cycle 37 mein hai.

## Cycle 36 — 2026-12-12

- Backend/MCP/scheduler: workspace move par bhi 5,000 had hai,
  sort order har jagah had par rukta hai aur sync ka bara order
  cap hota hai, token ke copy-paste spaces kaam nahi tor-tay,
  wahi password dobara naya nahi banta, maloom rastay par
  ghalat method 405 hai, library media link asal shakl mein
  save hota hai, www. domain aur colon handle mana hai,
  analytics refresh poora transaction hai (ghalti par rollback,
  kuch save nahi), sync qareebi row se pehchan rakhta hai, CSV
  mein | wali value formula nahi banti, server band honay par
  khali connection nahi latkati.
- Tool/website: website bara comment freeze nahi karta aur
  control/bidi harf yahin rukta hai, tool ke add/edit rastay
  bhi wahi rok lagatay hain, lamba brand chup chaap nahi
  kat-ta, pehli visit system light pasand dekhti hai, media
  file error saaf dikhta hai aur SVG mana hai, command palette
  fold cache par hai (cache v36).
- Tests 360/360. Tafseel ISSUES-150.md Cycle 36 mein hai.

## Cycle 35 — 2026-12-12

- Backend/MCP/scheduler: account delete doosri email wali
  audit nahi bigarta, .env escaped backslash wali value agli
  line nahi nigalti, JWT/key asal shakl mein hi chaltay hain,
  publish ki saaf nakami (not posted, unsuccessful,
  disconnected) kamyabi nahi hai, verify tasdeeq shaklain
  publish jaisi hain, MCP add_outreach object deta hai, sync
  duplicate jaanch index se hoti hai, CSV BOM ke saath jati
  hai, CORS preflight ijazat na ho to 403 hai, rate limit
  email type dekhti hai, 5,000 had API/MCP/scheduler par bhi
  hai, reset CLI lambi pipe had mein parhta hai.
- Tool/website: preview sirf asal hashtag rang pakarta hai
  aur purana Safari bhi chalta hai, search compatibility
  shaklain milati hai, website observer sirf naya node
  dekhta hai, space wala page naam account banta hai, account
  delete par ghair-number notes rehtay hain, queue search aik
  fold par hai, nayi post/copy/cross-post 5,000 had mein hai
  (cache v35).
- Tests 348/348. Tafseel ISSUES-150.md Cycle 35 mein hai.

## Cycle 34 — 2026-12-12

- Backend/MCP/scheduler: JWT mein crit/mustaqbil nbf/negative
  iat/lambi muddat mana hai, publish ki saaf nakami (Publish
  failed, Unable to publish, array wali failed) kamyabi nahi
  mani jati aur ok:1/published:true tasdeeq hai, na-dikhne wala
  password naya nahi banta, analytics puranay spaces walay
  account ko do dafa nahi ginta, search ligature/sigma/combining
  nishan milati hai, MCP create/update jawab kata hua hai,
  mustaqbil ka last_checked refresh nahi rokta, fractional
  expiry guzri hui nahi banti, na-dikhne wali pehchan aur nested
  scopes mana hain, share approve purana approver nahi badalta,
  .env single-quote multiline poori ati hai.
- Tool/website: brand link wali shakl sync nahi girati, sanitize
  pehle valid 5,000 leta hai, queue din group tartib sahi hai,
  bulk duplicate date/account dekhta hai aur had saaf hai,
  draft comment 5,000 had mein hai, outreach/inbox/bio/library
  pehli 200 dikhatay hain aur add par 5,000 had hai, CSV
  apostrophe roundtrip asal hai, website preview bara paste
  poora nahi ginta aur URL wala # hashtag nahi banta, offline
  website baghair slash bhi khulti hai (cache v34).
- Tests 338/338. Tafseel ISSUES-150.md Cycle 34 mein hai.

## Cycle 33 — 2026-12-12

- Backend/MCP/scheduler: provider ki nakami har shakl mein
  (ok:'failed'/'no'/0) publish/connect/refresh/analytics par
  rukti hai, ok:'true' tasdeeq hai, invisible tag harf caption
  nahi banta, search straße/øya bhi milati hai aur sirf nishan
  wali search saari list nahi deti, variant/history raw lambai
  had mein hai, history:'' khali list hai, analytics CSV formula
  band hai, password NFC/NFD dono chalta hai, JWT sakht hai,
  date-only expiry din ke akhir tak hai, refresh round 50 tak
  hai, MCP fractional id mana hai aur inbox kata hua ata hai,
  sync errors had mein atay hain, account delete par doosray
  email ki rate limit nahi urti, .env multiline/escape samajhta
  hai.
- Tool/website: grapheme katai lazy hai (lamba cluster aadha
  nahi kat-ta), audit label poora hai, queue pehli 200 dikhati
  hai aur "Aur dikhao" hai, date hisaab saal 9999/0099 par sahi
  hai, website tabs/price keyboard se chaltay hain (cache v33).
- Tests 331/331. Tafseel ISSUES-150.md Cycle 33 mein hai.

## Cycle 32 — 2026-12-12

- Backend/MCP/scheduler: variant asal shakl mein publish/share
  hoti hai, share comment preserve hai, connect/refresh/publish/
  analytics false-like jawab nakami hai, MCP bari line ka suffix
  nahi chalta, queue effective shakl aur lambai deti hai,
  list_posts variant/comment lambai deta hai, search accent
  milati hai.
- Tool/website: composer, preview, copy, outreach, inbox,
  library aur bulk asal text rakhtay hain, card/calendar variant
  dikhatay hain, naam sanitize trim hai, CSV apostrophe roundtrip
  asal hai, initials grapheme par hain, help page skip link ke
  saath hai (cache v32).
- Tests 324/324. Tafseel ISSUES-150.md Cycle 32 mein hai.

## Cycle 31 — 2026-12-12

- Backend/MCP/scheduler: na-dikhne wala handle har rastay par mana
  hai, caption/comment/note spaces bachtay hain, outreach/inbox
  retry aglay din bhi wahi record hai, library @foo/foo alag hain,
  share list variant dikhati hai, platforms ginati asal hai,
  IPv6 localhost har jagah chalta hai, provider "false" string
  nakami hai, MCP aakhri line aur annotation sach hain.
- Tool/website: sanitize ready/posted draft par rakhta hai, stats
  kharab number latest nahi banta, outreach from ghalat account
  nahi lagta, CSV had aur dikhne wala text check karta hai, backup
  ginati poori hai, try-it caption lazmi kehta hai, sparkline/list/
  due had mein hain, analytics dot gaya, OG copy sach hai
  (cache v31).
- Tests 317/317. Tafseel ISSUES-150.md Cycle 31 mein hai.

## Cycle 30 — 2026-12-12

- Backend/MCP: na-dikhne wala text (ZWJ/combining) caption, brand,
  workspace, naam, share comment aur variant nahi banta, khali
  history mana hai, analytics kul do dafa nahi gina jata aur
  account asal shakl mein ata hai, ready approve sync version
  barhata hai, secret URL IPv6 localhost par chalta hai.
- Tool/website: band brand dobara shuru par purani tareekhein
  saaf, Instagram post link brand nahi, duplicate jaanch account
  par hai, queue move manual sort par hai, calendar +N filter
  wala hai, lamba caption list mein kata dikhta hai, preview had
  mein segment karta hai, tablet touch 44px, hook madad grapheme
  par hai, CSV export jo chhora wo kehta hai, shortcuts band
  matlab band, analytics chart aakhri 60 par hai, llms copy sach
  hai (cache v30).
- Tests 310/310. Tafseel ISSUES-150.md Cycle 30 mein hai.

## Cycle 29 — 2026-12-12

- Backend/MCP: purana saal (0099/0999) timezone aur expiry mein
  asal hai, gehri JSON 500 nahi deti, MCP media asal href aur
  variant asal lambai par hai, naam hazaaron nishan nahi leta,
  queue due Karachi waqt par hai, retry aur share note asal
  haalat kehtay hain.
- Tool/website: draft lambi caption/comment save hoti hai,
  bulk/status/cross-post had sahi jagah hai, website 70,000 se
  lamba caption rokta hai, number baghair stats 0 nahi banta,
  account handle aur queue slot saaf hain, CSV status tareekhein
  aur caption spaces bachtay hain, backup override wapis ata
  hai (cache v29).
- Tests 303/303. Tafseel ISSUES-150.md Cycle 29 mein hai.

## Cycle 28 — 2026-12-12

- Backend/MCP/security: POST anjaan query mana hai, grapheme ke
  saath asal lambai ki had hai, analytics khali duplicate asal
  record nahi rokta aur number baghair record nahi banta,
  outreach/inbox tareekh aaj lagti hai, retry aur share jawab
  asal wajah kehtay hain, refresh par pehchan/platform/scopes
  jaanchay jatay hain, idempotency connection par hai, MCP
  tartib asal due waqt par hai.
- Tool/website/docs: caption aur pehla comment had har rastay
  par hai, copy mein comment kat-ta hai, CSV kharab lines skip
  hoti hain, link asal href lambai par hai, purana saal wali
  tareekh chalti hai, adhoori base64 mana hai, backup account
  jaanch hai, docs connect ki sach wali baat kehtay hain,
  calendar drag guzray waqt par poochta hai (cache v28).
- Tests 295/295. Tafseel ISSUES-150.md Cycle 28 mein hai.

## Cycle 27 — 2026-12-12

- Backend/MCP/security: posted ka mustaqbil waqt mana hai, summary
  ginati aur sync milan NFC par hai, bio path case asal hai, MCP
  limit variant wali shakl par hai, provider handle NFC aur kharab
  pehchan/scopes mana hain, anjaan query/body har rastay par 400 hai,
  kharab expiry tareekh aagay nahi barhti aur expiry 10 saal ke
  andar hai, scheduler asal due tartib mein publish karta hai,
  provider pehchan detail ki line nahi torti, share approve foran
  due saaf kehta hai.
- Tool/website: sanitize variant/bio saaf hai, duplicate milan NFC
  par hai, sender sirf @ nahi banta, outreach tartib sahi hai,
  reduced motion par animation band aur forced colors mein focus
  nazar ata hai, website connect ki sach wali baat kehti hai
  (cache v27).
- Tests 287/287. Tafseel ISSUES-150.md Cycle 27 mein hai.

## Cycle 26 — 2026-12-12

- Backend/MCP/security: '?/#'/'/' wala handle mana hai (u/naam aur
  page naam chalta hai), outreach tareekhein tartib mein hain,
  due list asal due waqt ki tartib mein hai,
  provider link asal href mein save hota hai, NFC milan scheduler/
  analytics/provider par bhi hai, API search Unicode par hai,
  base64 key baghair pad chalti hai aur kamzor key/secret mana hai,
  MCP tools par annotations hain aur create_post mein recycle/
  variants bhi hain, sync jawab stream hota hai, scheduler skipped
  ginati deta hai.
- Tool/website: search NFC par hai, CSV apostrophe/CR roundtrip
  theek hai, bio duplicate path case asal rakhta hai, website
  try-box ghalat media/khali caption par saaf rukta hai aur service
  worker register karta hai, theme-color har page par theme ke
  saath hai (cache v26).
- Tests 279/279. Tafseel ISSUES-150.md Cycle 26 mein hai.

## Cycle 25 — 2026-12-12

- Backend/MCP/security: 'constructor' platform/field ab 500 ya
  chup chaap pass nahi hota, control/bidi harf pehchan mein mana
  hain, pehla comment ready/posted par platform had mein hai,
  anjaan query/body field saaf mana hai, NFC duplicate account
  nahi banta, sirf spaces wala naya password aur sirf @ wala
  account/brand mana hai, link asal shakl mein save hota hai,
  history tareekh asal hai.
- Tool/website: sanitize control/bidi saaf karta hai, guzra waqt
  Ready karne par confirm ata hai, CSV duplicate header/extra
  cell chup chaap data nahi urata, website comment had platform
  wali hai, Review rang Ready se alag hai, chart series map se
  banti hai (cache v25).
- Tests 271/271. Tafseel ISSUES-150.md Cycle 25 mein hai.

## Cycle 24 — 2026-12-12

- Backend/security: share token rate-limit mein hash par hai, password
  badalne par reset token band hai, verify/invite update token par
  bandhay hain, provider redirect secret nahi le jata, bara jawab
  stream par rukta hai, aadha sync sach mein bataya jata hai, publish takrao
  published nahi hai, crypto IV/tag shakl sakht hai, posted retry
  aglay din bhi wahi record deti hai, account delete par email
  peeche nahi rehti, analytics CSV stream se jati hai.
- Tool: invite backend saaf dikhta hai, calendar Karachi par khulta
  hai, sirf @ search saari posts nahi lata, draft photo ka sach
  likha ata hai, notes __proto__ mehfooz hai, manual connect ghalat
  site nahi kholta, inbox haal sach par hai, bio had 120 hai,
  backup/notification Karachi tareekh par hain, share jawab batch
  mein load hotay hain, guzra bulk/calendar waqt draft rehta hai,
  CSV skip line sahi line ko duplicate nahi banati (cache v24).
- Tests 263/263. Tafseel ISSUES-150.md Cycle 24 mein hai.

## Cycle 23 — 2026-12-12

- Backend/MCP/scheduler: email ki asal haden, naam grapheme par,
  sirf asal Bearer login, CORS origin saaf milta hai, password
  badalne par verify token band, anjaan query mana, workspaces
  page par, role asal text, provider ki anjaan haalat connected
  nahi, pehchan/scopes saaf, audit grapheme par, kharab date due
  round nahi girati, timeout saaf number, MCP accounts page SQL
  se aur envelope sakht.
- Tool: sanitize/import sakht, Karachi/asal waqt ki tareekhen,
  queue group/search theek, save fail par purana data mehfooz,
  data media jaanch, LinkedIn alag shaklain mehfooz, ginati asal
  shakl par, recycle aaj se, share jawab load hue baghair dekha
  nahi lagta, sync placeholder nahi bhejta, team posts saari
  pages se, CSV draft/variant sach, queue slot khali waqt deta
  hai (cache v23).
- Tests 255/255. Tafseel ISSUES-150.md Cycle 23 mein hai.

## Cycle 22 — 2026-12-12

- Backend/MCP/scheduler: Unicode handle aik hi account hai, DST gap
  wala waqt aglay asal waqt par jata hai, posted post ki date lagti
  hai, LinkedIn Page variant har jagah chalti hai, verify expiry/
  scopes sakht hain, editor result badlay to ready post review mein
  jati hai, preview grapheme par kat-ti hai.
- Tool/website: lamba media/bio link sync nahi girata, CSV outreach
  Karachi tareekh par hai, recycle/bulk/calendar/day-label post ke
  timezone par hain, password grapheme mein gina jata hai, website
  lamba comment/media link saaf rokta hai (cache v22).
- Tests 247/247. Tafseel ISSUES-150.md Cycle 22 mein hai.

## Cycle 21 — 2026-12-12

- Security/backend: kharab domain wali email mana hai, expiry baghair
  purana invite nahi chalta, anjaan publish haalat published nahi
  mani jati, reset/verify token se pehle server ki tasdeeq hoti hai,
  website caption URL mein nahi jata.
- Backend/MCP/scheduler: googlebusiness alias har jagah, refresh
  expiry sakht, sirf tareekh wali expiry asal hai, team post ki
  tartib workspace ki line se, sync inbox sender milan, @@handle
  aik hi account hai.
- Tool: LinkedIn Page variant, outreach peeche status par asal DM
  tareekh, Karachi tareekh, bulk posted timezone, share expiry asal
  waqt, emoji-safe preview, connected ginati, account edit nishaan
  (cache v21).
- Tests 239/239. Tafseel ISSUES-150.md Cycle 21 mein hai.

## Cycle 20 — 2026-12-12

- Security/backend: connect state expiry baghair nahi chalta, andar wali
  publish nakami bhi nakami hai, editor posted post wapis nahi karta,
  kharab email mana hai, reset CLI Urdu/emoji password nahi bigarta.
- Backend/MCP/scheduler: edit hui post dobara due hoti hai, refresh
  expiry provider se ati hai, sync '@' wala record wahi row rakhta
  hai, MCP status sach hai, share list page SQL se ata hai.
- Tool: share list/revoke asal rastay par, best time/queue slot/posted
  date post ke timezone par, CSV/UTM/copy sach, bulk poori shakl
  (cache v20).
- Tests 231/231. Tafseel ISSUES-150.md Cycle 20 mein hai.

## Cycle 19 — 2026-12-12

- Security/backend: khali variant limit bypass band, ready post
  workspace/history/result badalnay par dobara review, posted par
  approver record, share approve record, connect link aur provider
  haalat/expiry sach, register band wali env values sach.
- Backend/MCP/scheduler: publish cancelled/in-progress published
  nahi, duplicate connection guard andaza nahi lagata, due list
  500 ke peeche nahi rukti, analytics refresh live sach, API
  search/tartib, sync purana field nahi rakhta, MCP kharab expiry
  aur pagination.
- Tool: timezone par tartib/overdue, filter mein move sahi,
  sanitize anjaan platform/link saaf, connected handle milan
  (cache v19).
- Tests 222/222. Tafseel ISSUES-150.md Cycle 19 mein hai.

## Cycle 18 — 2026-12-12

- Security/backend: invite wala workspace export se bahar, provider
  verify par client scopes nahi lagtay, demotion par
  connection/share band, workspace delete par publish queue saaf,
  kharab expiry connected nahi dikhti.
- Backend/MCP/scheduler: khali handle duplicate, profile link
  account mana, anjaan variant/be-had history mana, media link
  asal link ho, mustaqbil inbox aur outreach tareekh mismatch
  mana, analytics tareekh khud aaj lagti hai, scheduled jawab
  published nahi mana jata, MCP list par limit/offset.
- Tool: object/bool caption nahi banta, mustaqbil tareekhein sync
  nahi giratin, emoji har jagah aik character, tartib tay hai,
  search recycle/result/history/status/source tak (cache v18).
- Tests 213/213. Tafseel ISSUES-150.md Cycle 18 mein hai.

## Cycle 17 — 2026-12-12

- Security/backend: owner janay par owner_id baqi owner par, janay
  walay ke connection band, disconnect par scopes saaf, provider
  verify par client ki pehchan nahi lagti, reset CLI par password
  chhupa, scheduler server chalnay ke baad.
- Backend/MCP: analytics duplicate edit aur platform baghair record
  band, lambi variant sync hoti hai, media link apni kind hai,
  emoji grapheme gina jata hai, MCP expiry flag aur offset.
- Tool/website: bio/order/search/CSV theek, growth range se pehlay
  record se, bulk wajah sach, share wording sach (cache v17).
- Tests 206/206. Tafseel ISSUES-150.md Cycle 17 mein hai.

## Cycle 16 — 2026-12-12

- Security/backend: ready post ki qism/timezone badlay to review,
  share approve limit bypass band, pending refresh se connected
  nahi banta, member janay par share link band, MCP par link
  handle mana aur guzri expiry connected nahi dikhti.
- Scheduler/sync: publish ke beech variant/timezone badlay to nayi
  shakl posted nahi mani jati, fail ginati edit ke baad se hai,
  idempotency tartib se azad hai, sync '@' wala record wahi row
  rakhta hai, refresh duplicate report hota hai (cache v16).
- Tool: variant wali limit, delete password chhupa, pull par set/
  bio nahi kat-tay, dashboard '@' grouping, DST din ginati, CSV
  beech wala quote, slot waqt jaanch, search date/media/variant
  aur outreach note tak.
- Tests 189/189. Tafseel ISSUES-150.md Cycle 16 mein hai.

## Cycle 15 — 2026-12-12

- Schedule asal mein timezone par chalta hai: post ki qism aur
  timezone save/sync hotay hain (pehle sync in par girta tha) aur
  due waqt post ke timezone se banta hai. Publish ke baad edit hui
  post dobara due hoti hai (cache v15).
- Security/backend: workspace delete par ready post draft banti hai
  aur share link band hotay hain, guzri expiry par connected nahi
  lagta, refresh loop band hai, '@brand'/'brand' aik hai, search
  likha harf dhoondti hai, token ki type/had saaf hai.
- Tool: lambi variant nahi kat-ti, phone wali photo preview/reload/
  sync mein theek chalti hai, analytics '@' grouping theek hai,
  account naam se platform nahi tootta, CSV aur backup roundtrip
  poora hai, share link par client wohi shakl dekhta hai jo
  publish hogi.
- Tests 180/180. Tafseel ISSUES-150.md Cycle 15 mein hai.

## Cycle 14 — 2026-12-12

- Scheduler: copy-paste mein atki post account connect honay par
  khud due hoti hai, fail hui post edit ke baad dobara chalti hai,
  result ke andar wali nakami published nahi manti, aur post apnay
  platform ki variant shakl mein publish hoti hai (cache v14).
- Security/backend: ready post ki approval nayi baat par nahi lagti,
  editor share link se ready post nahi girata, '@handle'/'handle'
  aik account hai, workspace_id coercion band hai, platform limit
  backend/MCP par bhi hai, viewer ko team queue detail nahi milti.
- Tool: owner demote UI se hota hai, disconnect confirm aik dafa,
  puranay connected nishaan auth badalnay par saaf, calendar Monday
  se, CSV duplicate/kharab line skip, lambai ki jaanch wahin.
- Tests 170/170. Tafseel ISSUES-150.md Cycle 14 mein hai.

## Cycle 13 — 2026-12-12

- Tool ka sab se bara fix: local post/brand/message ke button ab
  asal id par chaltay hain (pehle 0 id par ja kar kaam hi nahi
  karte thay). Duplicate/recycle copy purana result nahi le jati,
  import sanitize ghalat record ko jhoota nahi banata, team se
  personal hui post ghayab nahi hoti, purana async jawab naye
  workspace ko nahi dabata, disconnect jhooti kamyabi nahi deta,
  media links bhi server sync hotay hain, queue search account/
  team naam se bhi dhundti hai (cache v13).
- Security/backend: doosray ki personal post apni team mein nahi
  kheench sakte, sync duplicate server record nahi banata, connect
  ki lambi pehchan kat-ti nahi, share approve ka record lagta hai,
  mustaqbil ki outreach/posted tareekh mana hai, account chuna na
  ho aur kai connected hon to publish rukti hai, login/register
  rate bucket alag hain, baghair tv wala token nahi chalta.
- Website copy sach par hai: direct publishing ka baghair test
  wala dawa hata diya.
- Tests 170/170. Tafseel ISSUES-150.md Cycle 13 mein hai.

## Cycle 12 — 2026-12-12

- Security: editor ready personal post team mein le ja kar approval
  bypass nahi kar sakta, purani Idempotency-Key alag body ya team se
  hatne ke baad purana record nahi deti, reset token aik saath do
  dafa nahi chalta, backend address khali karne par bhi purana token
  saaf hota hai, password wala link kahin save nahi hota.
- Backend: publish guard sirf BulkPublish connection ginta hai,
  connected provider chup chaap nahi badalta, .env MCP aur CLI bhi
  parhtay hain, query filter sakht hai, account delete par team ki
  publish history aur share link rehtay hain, TRUST_PROXY/key/DB
  version ki sakht jaanch hai.
- Tool/website: pull mein ghayab hisa local data nahi urata, save
  fail par sync version aagay nahi badhta, Undo nayi posts nahi
  kaat-ta, purana async jawab naye workspace ko nahi dabata, ghalat
  hash crash nahi karta, 404 gehray rastay par bhi theek khulta hai
  (cache v12), website demo mein Review ka apna rang hai.
- Tests 151/151. Tafseel ISSUES-150.md Cycle 12 mein hai.

## Cycle 11 — 2026-12-12

- Security: editor share link se khud approve karke admin approval
  bypass nahi kar sakta, admin editor ka link band kar sakta hai,
  admin invite hue admin ka role neeche nahi kar sakta, password
  badalne/account delete par sakht rate limit, reset CLI ka password
  stdin se ata hai command mein nahi, BulkPublish key error detail
  mein save nahi hoti.
- Backend: scheduler/MCP/share ki tabdeeli par sync_version badhta hai,
  typo wala field saaf 400 deta hai, result:[] published nahi mana
  jata, bahar ka jawab had mein parha jata hai, updated_at millisecond
  tak hai, personal workspace apna hi milta hai, server saaf band
  hota hai.
- Tool/website: login par puranay sync hash saaf hotay hain, emoji
  ginati har jagah aik character hai, connect screen click ke saath
  khulti hai, adhoori team list local post nahi urati, modal khula ho
  to shortcut nahi chalta, import settings save ke baad lagti hain,
  audit record Roman Urdu mein hai, service worker anjaan rastay par
  404 deta hai (cache v11).
- Tests 140/140. Tafseel ISSUES-150.md Cycle 11 mein hai.

## Cycle 10 — 2026-12-12

- Backend: page/id ki sakht jaanch (bara offset 500 nahi deta, 0x1 wala
  id record nahi kholta), refresh ke beech disconnect ho to token wapis
  zinda nahi hota, publish ke beech edit hui post posted nahi mani
  jati, dobara try ki pehchan content se hai, forgot ka jawab webhook
  ke intezaar se dheema nahi hota.
- MCP: typo wala argument saaf error deta hai, notification ka jawab
  nahi jata, batch par saaf invalid request, bara chunk sahi lines
  nahi urata.
- Tool: calendar drag team/posted post nahi badalta, queue filter taza
  rehta hai, edit par account/workspace khamoshi se nahi badalta, team
  save ke baad browser save fail ho to duplicate nahi banta, analytics
  ka mustaqbil/bara record rukta hai aur totals ka label sach hai,
  best time Karachi se ginna hai, emoji aik character hai, backup ka
  ghayab hisa data nahi urata, UTM hash se pehle lagta hai, bulk posted
  par history aur recycle copy banti hai.
- Service worker sirf apnay puranay cache urata hai (cache v10),
  website ka theme-color theme ke saath badalta hai, ask dialog ke
  khaanay ko label mila.
- Tests 123/123. Tafseel ISSUES-150.md Cycle 10 mein hai.

## Cycle 9 — 2026-12-12

- Tool: account note save wala delegation regression band (data-act2),
  sync pull par team post duplicate nahi, puranay backend ka token naye
  address par leak nahi hota, backup import ka address jaanch kar lagta
  hai, bulk delete team post nahi urata, CSV BOM/had theek, calendar
  mein "+aur" ishara, owner transfer UI se, share do click rok.
- Backend/MCP: BulkPublish key http par nahi jati, result:null published
  nahi mana jata, reschedule hui post purani copy se publish nahi hoti,
  refresh fail par valid token wala account connected rehta hai,
  workspace id aur connect type sakht, mustaqbil ka analytics record
  nahi banta, server default sirf localhost par sunta hai.
- Tests 115/115. Tafseel ISSUES-150.md Cycle 9 mein hai.

## Launch pack — 2026-12-12

- `terms.html` + `terms.css` naye: privacy/help walay andaaz mein English
  sach wali terms (free tool, data browser/optional backend mein, social
  accounts aur content user ke apnay, publish copy-paste ya MCP se, koi
  guarantee nahi, disconnect/delete ka haq), CSP privacy jaisa sakht.
- Terms link website footer, tool ke side footer, help aur privacy mein
  laga; sitemap mein terms add (`update-sitemap.py` se, kul 4 pages),
  offline cache shell mein bhi terms shamil.
- `LAUNCH.md` naya: Asad ke sirf steps tartib se — GitHub Pages,
  BulkPublish password + OAuth (free had 3 channels/roz 1 post sach ke
  saath), Render backend env vars ki poori list (`HOST=0.0.0.0` samait),
  GSC/Bing sitemap, pehli test post, team invite; har step ke baad
  verify ka tareeqa aur aakhir mein launch checklist.
- `backend/.env.example` mein `HOST` add: live server par `0.0.0.0`
  lazmi hai, warna backend bahar se nahi khulta.

## Cycle 8 — 2026-12-12

- Tool/website: CSS aur JS alag files mein (`app.css`, `app.js`, `theme.js`,
  website ki apni `website.css`/`website.js`), inline onclick/style khatam,
  CSP sakht (`script-src 'self'`, `style-src 'self'`, unsafe-inline nahi).
  Tool HTML 268 KB se 42 KB reh gaya, baqi cache hota hai.
- Backend/MCP: MCP par viewer ko team email chhupi aur result likhna band,
  resend-verify rate limit, share approve/changes ka post par asal asar,
  export mein share record, secret walay URL sirf https, token jaanch sakht.
- Tests 105/105. Tafseel ISSUES-150.md Cycle 8 mein hai.

## Cycle 7 — 2026-12-12

- Tool: browser confirm/prompt ki jagah apna dialog (password wala khaana
  chhupa rehta hai), inline style class mein (58 se 8, sirf dynamic walay),
  unified inbox (comments/DM aik jagah), post result (reach/saves/clicks),
  calendar brand/team filter, analytics har account ka alag card.
- Backend: password reset + email verify (token webhook se, hash database
  mein), client share link (dekhna/comment/approve, revoke), inbox API +
  sync, analytics duplicate rok account-wise, editor ready post badlay to
  dobara review, owner delete par workspace transfer, scheduler claim
  atomic aur recycle copy mein variants mehfooz.
- Website: ginati wala dawa hata, share link/inbox/results ki sach wali copy.
- Tests 95/95. Tafseel ISSUES-150.md Cycle 7 mein hai.

## Cycle 6 — 2026-12-12

- Tool: section naam Roman Urdu, Agent teams tool se hata (plan docs mein hai),
  composer settings templates/bulk se pehle, apnay hashtag/prompt set, media
  links, CSV ana jana, notification opt-in, post history aur X/LinkedIn
  variants, copy se pehle platform chunna, recycle series rokna.
- Backend: logout/password-change par token server se band, password reset
  CLI, sync hisso mein aur sirf badla hua hisa, outreach note/masla/jawab,
  analytics account wise, scheduler copy-paste spam rok.
- Website: competitor qeematon ke source link, demo saadi example rows,
  help page, privacy ki apni OG image, sitemap script se banta hai.
- Tests 85/85. Tafseel ISSUES-150.md Cycle 6 mein hai.

## Cycle 5 — 2026-12-12

- Nayi entry hamesha sab se upar hogi; neeche wali saari entries isi tareekh
  ki hain, un ki tartib waqt ke hisaab se purani se nayi ki taraf hai.
- Backend: rate limit database mein, token 1 din, expiry ka saaf nishaan,
  production mein encryption key lazmi aur key rotate ka tareeqa.
- Tool: connect list group ke saath, dashboard par connected ginati, backup
  yaad-dihani, photo preview click par load, search debounce, UTM aur
  hashtag ginati, Queue platform filter saaray 19 platforms par.
- Tests 75/75. Tafseel ISSUES-150.md Cycle 5 mein hai.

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
- docs/reports/COMPLETE-REPORT.md: kul counts, verify, fix aur Asad ke sirf steps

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
  docs/reports/SKILLS-APPLIED.md mein (jo relevant nahi, wajah ke saath)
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
- `MCP-SETUP.md`, `docs/reports/SKILLS-USED.md` aur `mcp.json` add hue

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
