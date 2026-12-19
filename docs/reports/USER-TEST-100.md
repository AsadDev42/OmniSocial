# OmniSocial — 100 Users Real-World Test

Tareekh: 2026-12-12. Tareeqa: asal backend server chala kar (in-memory SQLite, ephemeral port), 100 personas, 10 aik saath (concurrency 10), har persona alag IP. Dobara chalana ho to: `cd backend && npm run test:user100`.

## Nateeja

- Personas: **100/100 pass**
- Checks: **3,970/3,970 pass**, requests 3,990
- Waqt: lagbhag 17-21 second, latency p50 11ms, p95 lagbhag 300ms, p99 lagbhag 500ms (p95 zyada tar password hash ka waqt hai)
- Status ginati: 200 x1800, 201 x1410, 400 x440 (ghalat data jaan boojh kar), 401 x200, 403 x40 (role rok), 409 x100 (connect verify pending, jhoota connected nahi)
- Backend test suite: **130/130 pass** (`npm test`, is mein 7 naye User100/RealWorld regression tests shamil hain)

## 100 personas (10 qism x 10)

| Qism | Personas | Device | Checks/persona | Nateeja |
|---|---|---|---|---|
| Mobile creator | 10 | mobile/desktop mix | 37 | 10/10 pass |
| Agency owner | 10 | mobile/desktop mix | 41 | 10/10 pass |
| Freelancer | 10 | mobile/desktop mix | 37 | 10/10 pass |
| Small business | 10 | mobile/desktop mix | 41 | 10/10 pass |
| Team editor | 10 | mobile/desktop mix | 44 | 10/10 pass |
| Team viewer/client | 10 | mobile/desktop mix | 43 | 10/10 pass |
| Heavy poster (100 posts) | 10 | mobile/desktop mix | 39 | 10/10 pass |
| Analytics watcher | 10 | mobile/desktop mix | 37 | 10/10 pass |
| Outreach wala | 10 | mobile/desktop mix | 37 | 10/10 pass |
| Naya user / ghalat data | 10 | mobile/desktop mix | 41 | 10/10 pass |

Har persona ke platform 19 platforms mein ghumaye gaye, taake har platform kam az kam 5 dafa test ho.

## Har persona ka flow jo test hua

- Register, ghalat password login (401), sahi login, /me, personal workspace
- Connect start, provider verify baghair complete par pending 409 (jhoota connected nahi), connections list, disconnect
- Post draft/review/ready banana (Urdu caption, emoji, multi-line), owner approval, queue/due/publish-queue list
- Analytics 3 record (same din dobara = update, duplicate nahi), summary (19 platforms), CSV export
- Outreach, library hashtag set, bio link, inbox message, account note
- Client share link: public view + approve comment
- Account export, sync load
- Ghalat data: khali post, ghalat platform, ghalat date (2026-02-30), ghalat limit, nakli token — sab saaf reject
- Lambi post 5,000 characters
- Agency/small business: team workspace, editor invite, members list, audit log
- Editor: invite accept, draft bana sakta hai, approve nahi kar sakta (403), owner approve karta hai, connect nahi kar sakta
- Viewer: invite accept, post nahi bana sakta (403), dekh sakta hai, connect nahi kar sakta
- Heavy poster: 100 posts sync import, phir poori list wapis
- Naya user: ghalat email/short password, ready baghair date, mustaqbil ki analytics date, javascript: link — sab reject

## Alag real-world scenarios

- Same IP (office/NAT) se 100 register: pehle 20 ke baad block thay, fix ke baad **100/100**
- Aik account par 21 ghalat login: 429 (brute-force ab bhi rukta hai), doosra banda usi IP se login kar sakta hai
- API burst: aik user 300/min se zyada jaye to sirf wahi rukta hai, doosra user usi IP par chalta rehta hai
- Duplicate register race: 10 aik saath same email, sirf 1 bana, 9 ko 409
- Do device sync: puranay base par push ab 409, pehle device ka data mehfooz
- Parallel edit: 10 aik saath same post edit, sab 200, aakhri jeeta (koi crash nahi)
- 100 posts default list: saaray 100 wapis, total sahi
- Logout: doosray device ka token bhi band (401) — jaan boojh kar aisa hai
- 20 parallel login ke darmiyan health check 23ms mein jawab (async password hash ke baad)
- Frontend static check: JS syntax sab files pass, duplicate id 0 (tool 200 ids, website 22), viewport dono jagah, mobile media queries + 44px touch target, backend fetch 30 second timeout

## Issue jo milay aur fix hue (3)

1. **Same-IP rate limit (bara masla):** login/register limit sirf IP par thi (20/15min). Office, university ya carrier NAT ke peeche 100 bandon mein sirf pehle 20 register ho sakte thay, 80 block. API limit bhi 300/min poori IP par shared thi. Fix: asal limit account/user par (login/register per email+IP 20, API per user 300/min), IP par sirf unchi ceiling (auth 300/15min, API 6000/min). Brute-force aik account par ab bhi rukta hai.
2. **Do-device sync data loss:** device A push kare, device B puranay local data se push kare to A ki post chup chaap ur jati thi. Fix: har user ka `sync_version`, push par `base_version` purana ho to 409 aur saaf paighaam ke pehle pull karo. Frontend version yaad rakhta hai aur har chunk ke saath bhejta hai. Baghair base_version purana tareeqa waisa hi chalta hai.
3. **Password hash event loop rokta tha:** `scryptSync` ki wajah se login burst ke darmiyan baqi requests ruk jati theen. Fix: API raston par async scrypt (register, login, reset, change-password, account delete). Login burst ke darmiyan health ab 23ms mein jawab deta hai.

## Real-world maslay wala round (Asad ki hidayat par)

| Masla | Test | Nateeja |
|---|---|---|
| Double click | Same post 2 dafa parallel + slow retry | Pehle duplicate banti thi. Fix: frontend guard + backend Idempotency-Key, ab wahi post wapis ati hai |
| Slow internet | Timeout ke baad dobara dabana, sync chunk beech mein rukna | Idempotency-Key se duplicate nahi; sync hash/version har chunk par save, resume wahi se |
| Session expire | Expire token se API | 401 saaf paighaam, frontend login expire bata kar local data mehfooz rakhta hai |
| Mobile chhoti screen | 320px nazar se CSS check | Viewport, bottom nav, 44px touch target, table scroll, calendar chip kat-ta hai. Asal device par visual check baqi hai |
| Ghalat input | Toota JSON, 11MB data, XSS caption, ghalat date/platform | 400/413 saaf reject; XSS caption text ke tor par save, frontend escape karta hai |
| Team member ki galti | Editor owner ki post edit/delete, ghalat email invite accept, nikla member access | 403/400 sab jagah; member nikaaltay hi team post dikhna band |
| Disconnect ke baad post | Account disconnect karke ready post scheduler mein | Publish nahi hoti, copy-paste mode mein saaf wajah ke saath rukti hai |
| Data zyada | 5,000 posts sync/list/pull, 5,001 sync | 5,000 chalti hai (list lagbhag 55ms, 2MB jawab), 5,001 saaf reject aur purana data mehfooz |
| Purani date ready post | 2020 ki ready post | Foran due hoti hai lekin 7 din se purani khud publish nahi hoti, pehle dekhne ko kehti hai |

## Sach wali hadain

- Asal browser/phone par visual test is machine par nahi ho saka; mobile layout CSS aur code parh kar verify hai, asal device par nahi
- Connect complete asal OAuth se test nahi hua (BulkPublish account connect baqi hai); verify baghair pending rehne wala rasta test hua hai, jo sach wala haal hai
- Slow network asal throttling se nahi, code ke 30 second timeout aur error paighaam se verify hai
- Latency is machine ki hai (in-memory DB); asal server par network ka waqt aur lagega
- Parallel edit mein aakhri edit jeet-ta hai, darmiyan wala edit chup chaap dab jata hai — team post par approval flow is ko kam karta hai, lekin asal conflict warning abhi nahi hai

## Files

- `backend/scripts/user100.js` — poora 100 personas wala run (`npm run test:user100`)
- `backend/test/user100.test.js` — 4 regression tests, aam `npm test` mein shamil
