# OmniSocial — Changelog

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
