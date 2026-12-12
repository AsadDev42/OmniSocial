# OmniSocial — Flow Logic (pehle logic, phir design)

Asad ka usool (2026-12-12): pehle flow complete, phir design aur working.
Flow complete na ho to product fail hai, chahe QA pass kar de. Ye file har
flow ko kagaz par A-to-Z likhti hai: har step, har faisla, har error halat,
data kahan se ata hai aur kahan jata hai. Phir har flow asal code mein trace
hota hai. Jo kagaz par hai lekin code mein nahi, wo missing hai. Jo docs
dawa karte hain lekin code mein nahi, wo hallucination hai.

## Product ka maqsad, aik line mein
Asad (video editor, Pixel2Tech, Lahore) apnay saaray social accounts aik
jagah se chalaye: post likhe, schedule kare, team/client se approve karwaye,
waqt par publish ho, brands ko outreach ka follow-up hisaab rahe, aur har
platform ke number nazar ayen. Free. Team add kar sakay.

## User kon hai, asal mein
1. Asad khud — roz post + 20 brand outreach, mobile aur desktop.
2. Us ki team — editor draft banaye, admin approve kare.
3. Client — sirf apni post dekhe aur approve/reject kare, login ke baghair.
4. Naya user — pehli baar aye, apnay accounts lagaye, pehli post kare.
   (Product sirf Asad ke liye nahi, ready-to-launch hai, is liye naya user
   ka flow bhi complete hona chahiye. Hardcode handle yahin fail hota hai.)

## Data kahan rehta hai, sach
- Default: browser localStorage. Koi login lazmi nahi.
- Optional backend: Express + SQLite, login ke baad sync. Backend na ho to
  tool local chalta hai, lekin team/connect/publish walay flow backend ke
  baghair adhooray hain — ye baat user ko wahi nazar ani chahiye jahan wo
  atakay, docs mein chhupi hui nahi.
- Asal publish: BulkPublish MCP/API key + connected account ke baad.
  Us se pehle publish = copy-paste. Ye sach har jagah likha ho.

---

## Flow 1 — Naya user, pehli baar
1. Tool khulta hai. Dashboard par kya dikhta hai? Khali haal mein agla
   qadam saaf nazar aye: account lagao → pehli post → schedule.
2. Accounts: apna handle add/edit kar sakay. Asad ke handle default hon to
   naya user unhein badal/mita sakay, phansa na rahe.
3. Pehli post banaye, queue mein jaye, calendar par dikhe.
4. Reload kare to sab wapis mile. Doosray browser/device par data nahi
   milega jab tak backend sync na ho — ye pehle din pata chale, data
   khonay ke baad nahi. Backup export ka rasta nazar aye.
Error halat: storage full, private mode, purana kharab data — tool crash
na ho, saaf wajah aur rasta mile.

## Flow 2 — Post banana (composer)
1. Caption likho. Character count aur limit platform ke hisaab se live.
2. Platform chuno. Cross-post: yehi caption doosray platforms par bhi,
   har aik ki limit alag jaanchi jaye, lamba ho to skip + wajah, chup
   chaap kata hua na jaye.
3. Post ki qism: post/reel/story/carousel/video/text. Reel hai to media
   lazmi? Story ka waqt? Qism sirf label na ho, flow par asar ho ya saaf
   likha ho ke sirf pehchan hai.
4. Media: link YA phone se photo/video upload. Upload hui file reload ke
   baad bhi rahe, publish/copy ke waqt asal mein kaam aye. Bari file par
   saaf error, aadhi save na ho.
5. Date/time/timezone/status. Ready hai to date lazmi. Guzra waqt ho to
   warning. Timezone asal mein due waqt badle, sirf label na ho.
6. Pehla comment, recycle (7/14/30), account chuno (kis handle par jayegi),
   workspace chuno agar team hai.
7. Draft autosave: likhtay hue save, page band ho to wapis. Edit ke
   darmiyan cancel ho to asal post kharab na ho.
8. Duplicate caption par confirm. Khali caption, limit se zyada, ghalat
   link par saaf error aur post na bane.
Data: post localStorage + (backend ho to) sync se server. Har field jo
composer mein hai wo save, reload, export, sync, backend — paanchon jagah
zinda rahe. Jo field sirf screen par hai aur save nahi hoti, wo jhoot hai.

## Flow 3 — Queue aur approval
1. Status: draft → review → ready → posted. Har status ka matlab saaf.
2. Editor draft/review bana sakay, ready sirf admin/owner. Local mode mein
   koi rok nahi, ye sach hai; backend mode mein backend rokay.
3. Client share link: client login ke baghair post dekhe, approve/reject
   + comment kare, faisla wapis tool mein nazar aye aur status badle.
   Link expire/revoke ho sakay. Ghalat link par kuch leak na ho.
4. Queue: search/filter/sort/drag order/bulk action, sab asal data badlein
   aur reload par rahen. Date guzar jaye aur posted na ho to warning.
5. Copy: caption + pehla comment, platform variant ho to wohi copy ho.
6. Delete par undo, undo asal mein wapis laye.

## Flow 4 — Schedule aur publish
1. Ready post waqt par due hoti hai (post ke apnay timezone mein).
2. Backend scheduler har minute due post uthaye.
3. Faislay: API key hai? Account connected hai? Us platform ke kai account
   hain to post mein chuna hua account konsa? Koi bhi jawab na ho to
   publish NA ho, copy-paste haal mein jaye aur wajah user ko nazar aye.
4. Publish asal API call hai, jawab ki jaanch: error wala jawab published
   NA mana jaye. Fail ho to retry, had ke baad rukay, user ko pata chale.
5. Published honay par status posted, recycle hai to agli copy draft mein.
6. Backend band ho / key na ho: post chup chaap ghayab na ho, queue mein
   wajah ke saath khari rahe.
7. Local mode mein scheduler hai hi nahi: waqt guzarne par user ko pata
   chale ke post abhi gayi nahi, khud copy karke lagani hai.

## Flow 5 — Calendar
Mahina/hafta view, aaj highlight, din par click se us date ki post,
drag se date badle aur save ho, queue slots se agla khali waqt lage.
Calendar par jo dikhta hai wohi queue mein ho, do alag sach na hon.

## Flow 6 — Accounts aur connect
1. Accounts list: add/edit/delete, note save, profile link asal jagah jaye.
2. Connect: har platform aik baar OAuth (BulkPublish par), yahan status
   asal haal dikhaye. Tick lagana connect hona NAHI hai — agar tick sirf
   hisaab hai to waisa hi likha ho, "connected" ka jhoota dawa na ho.
3. Backend mode: connection server par save, token encrypted, expiry se
   pehle refresh, fail ho to sirf usi account par dobara connect.
4. Disconnect kabhi bhi: confirm, token delete, status foran badle,
   us account ki ready posts publish na hon.
5. Jo platform MCP support nahi karta (Facebook Group) wahan sach likha ho.

## Flow 7 — Team
1. Workspace banao, naam badlo, chhoro, delete karo (akhri owner guard).
2. Invite: email + role, token aik baar, hash save. Invite asal mein
   member tak kaise pohanchta hai? Email jati hai ya link haath se bhejna
   hai — jo sach hai wo UI mein likha ho.
3. Accept: sahi email wala hi accept kare, role mile, team ka data dikhe.
4. Roles: owner/admin/editor/viewer, har role kya kar sakta hai backend
   rokay, sirf button chhupana kaafi nahi.
5. Member hatao to access foran band. Audit log: kis ne kab kya kiya.
6. Team ka data asal mein share hota hai: editor ki post admin ko dikhe.
   Agar har user ka data alag hai to team sirf naam ki hai — ye sab se
   bara flow sawal hai, code se saboot chahiye.

## Flow 8 — Outreach
Brand add (kis account se DM gaya), duplicate jaanch, status DM gaya →
follow-up → jawab. Day 3 aur day 7 follow-up due, dashboard/nav mein
count. Note edit, delete undo. Due ka hisaab asal tareekh se, reload par
waisa hi.

## Flow 9 — Inbox
Message kahan se ata hai? Asal platform se (connect ke baad) ya haath se
likha hua? Jo sach hai wo likha ho. Jawab asal mein jata hai ya copy-paste
hai? Status new/replied, delete undo.

## Flow 10 — Analytics
1. Har platform ka number: followers/reach/engagement/posts, growth
   pichlay record se, chart, range filter, CSV export.
2. Data kahan se: manual record, ya live API (connect ke baad). Live
   button dabane par jhoota number na aye, saaf jawab aye.
3. Post ke result (reach/saves/clicks) likhne ka rasta ho aur wo kahin
   dikhe bhi, sirf save hona kaafi nahi.

## Flow 11 — Library, bio, backup
Hashtag/prompt/template click par copy ya composer mein lage. Apna item
add/delete. Bio links add/copy/delete. Media links save aur composer mein
istemal. Export poora backup, import confirm ke baad, ghalat file reject,
round-trip mein har cheez wapis. CSV import/export asal mein chale.
Data reset do confirm ke saath.

## Flow 12 — Backend login aur sync
1. Address + email + password, register/login, verify, forgot/reset.
   Verify/reset ki email asal mein jati hai ya token screen par milta
   hai — sach likha ho, warna user atak jayega.
2. Push: local data server par. Pull: server data local par, confirm ke
   baad. Do device par alag tabdeeli ho to chup chaap data na uray,
   conflict saaf nazar aye.
3. Har field sync mein zinda rahe: jo local hai wo server par, jo server
   se aya wo local mein, koi field raste mein ghayab na ho.
4. Logout, password change, account delete (password ke saath).
5. Backend band ho to tool local chale, sync haal sidebar mein saaf.

## Flow 13 — MCP server
AI assistant tools se post/account/outreach/analytics par kaam kare.
Role ki rok MCP par bhi lage. Ghalat data par saaf error. MCP se bani
post tool mein dikhe (aik hi database).

## Flow 14 — Website
English landing, har dawa sach, har link asal jagah, demo asal clickable,
try-it preview asal limit ginay, pricing muqabla sach, FAQ, help, privacy,
terms, 404. Jo feature nahi hai wo website par "hai" na likha ho.

## Flow 15 — Notifications aur roz ka istemal
Follow-up due, post due, publish fail — user ko pata kaise chalta hai?
Browser notification ijazat ke saath, na mile to tool ke andar saaf nishan.
Keyboard shortcuts, command palette, theme, PWA offline — offline mein
kya chalta hai aur kya nahi, sach likha ho.

---

## Trace ka nateeja (2026-12-12, logic review)
Neeche har flow ka asal haal hai, code trace aur chala kar verify karke.

### Trace mein jo adhoora mila (2026-12-12 logic review)
Andar ka system (record rakhna) asal hai. Bahar se jodne walay flow hook thay:
publish, account connect, email, live analytics, token refresh. QA fake
server laga kar pass ho jata tha, asal provider kabhi test nahi hua tha.
Yehi Asad wali hallucination hai: button hai, screen hai, test pass hai,
lekin A-to-Z kaam pura nahi.

Flow todnay walay maslay jo milay aur fix hue:
- Cross-post chips puranay rehtay thay, selection agli post par lag jati thi.
- Draft sirf caption bachata tha, baqi settings reload par ur jati theen.
- Calendar par edit ke doran click purani post overwrite karta tha.
- Account add composer dropdown mein nahi ata tha, delete hi nahi tha.
- Onboarding local mode mein kabhi complete nahi hota tha.
- Inbox mein account field hi nahi tha, search nahi thi.
- Analytics range puranay record ko chhupa deti thi.
- Invite link nahi tha, token haath se likhna parta tha.
- Share link revoke/list/client jawab dekhne ka UI nahi tha.
- Bio edit/order, media composer mein lagana, outreach seedha jawab — missing.
- Sync khud nahi hota tha, doosra user login kare to pehle ka data push
  ho sakta tha, baghair base_version khali push server data ura deta tha.
- Forgot-password par email jaye baghair "bhej diya" jawab ata tha.
- Share comment ki owner ko khabar nahi milti thi.
- Workspace leave par owner_id puranay owner par rehta tha.

Docs ke jhootay/puranay daway jo theek hue:
- Agents section tool mein hai hi nahi tha, docs feature batatay thay.
- mcp.json mein BulkPublish server hi nahi tha, docs placeholder batatay thay.
- "Har platform OAuth", "token khud refresh", "sab complete" baghair shart
  walay daway sach par aye. PRODUCT/ONBOARDING/COMPLETE/FINAL ginati theek hui.

### Ab bhi baqi hai, sach
- Asal publish BulkPublish account connect honay par hi confirm hoga.
  Publish contract (tool naam/arguments) andaza hai, asal account par test
  nahi hua. Tab tak publish copy-paste hai, ye har jagah likha hai.
- Account connected honay ka asal rasta provider verify par hai, jo abhi
  set nahi. Is liye aaj koi account asal mein connected nahi ho sakta.
- Email service lagi nahi: verify/reset/invite email nahi jati, webhook
  ya haath se link bhejna parta hai. Ab jawab sach bolta hai.
- Live analytics asal source se jura nahi, manual record hi asal number hai.
- Team mein sirf posts/connections share hotay hain; outreach, analytics,
  inbox, accounts har user ke alag hain.
- Inbox/outreach/bio record walay module hain: jawab/DM asal mein nahi
  jata, bio ka public page nahi hai.
- Bari video upload nahi, link dena parta hai. Facebook Group manual hai.
- Hosted backend nahi, team/sync/publish ke liye deploy karna parta hai.

### Verify
- Backend tests: 287/287 pass (npm test, 2026-12-12 raat).
- Frontend jsdom flow tests: 76/76 pass (draft reload, cross-post, calendar,
  accounts, onboarding, inbox, analytics, invite link, share links, sync).
- app.js syntax check pass.
