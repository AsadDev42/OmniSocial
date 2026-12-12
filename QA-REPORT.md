# OmniSocial — QA Report (2026-12-12)

> Purani report hai (2026-12-12 ki pehli jaanch). Us waqt ki ginati thi. Asal haal ab BACKEND.md aur ISSUES-150.md mein hai.

Har card, button, link aur flow code parh kar trace kiya gaya. Static ginati script
se nikali, dynamic rows (post/outreach/bio/calendar din) code se ginay.
Neeche wali ginati is QA pass (2026-12-12) ki hai; baad ke fix batches se
buttons/inputs ki tadaad badal sakti hai. Backend ke counts pakkay hain:
32 endpoints, 9 tests, MCP 9 tools.

## Kya check hua

| Cheez | Ginati |
|---|---|
| Tool buttons (static HTML) | 42 |
| Website buttons | 1 (theme toggle) |
| Links tool + website + privacy + 404 | 15 + 22 + 5 + 1 |
| Inputs / selects / textareas (tool) | 16 / 6 / 2 |
| Inline handlers (onclick/onchange/oninput) | 38 |
| Dynamic buttons | post row 6, outreach row 2, bio row 2, templates 6, hashtag sets 5, prompts 4, accounts 10 link + 10 note, connect 7 link + 7 checkbox, calendar 28–31 din |
| Flows A-to-Z | 15 (REQUIREMENTS.md) |
| Backend endpoints | 32 + MCP 9 tools |

Script check: har handler ka function mojood, har getElementById ka element mojood,
koi duplicate id nahi, saaray local links aur anchors asal jagah jatay hain.

## Broken milay aur fix hue (18)

1. **Backend sync notes ghalat account par jatay thay** — notes 10 accounts ke index
   se thay, push 7 connect-platforms ke index se bhej raha tha. Ab PLATFORMS se
   naam+handle ke saath jatay hain, pull naam se milata hai.
2. **Sync par library delete ho jati thi** — frontend library bhejta hi nahi tha aur
   backend absent key ko khali samajh kar delete kar deta tha. Ab jo key bheji nahi,
   wo server par mehfooz rehti hai (test ke saath).
3. **Analytics mein Threads option hi nahi tha** — add kar diya.
4. **Mobile par theme button ghayab tha** — sidefoot mobile par chhupa tha. Ab
   button dikhta hai, links chhupay rehtay hain.
5. **Import label keyboard se nahi dabta tha** — file input display:none tha. Ab
   focusable hai, focus ring label par ata hai.
6. **Bulk mein ghalat date chal jati thi** — 2026-02-30 jaisi date accept ho jati
   thi, platform case-sensitive tha. Ab asal calendar date check aur platform
   case-insensitive, ghalat line skip count ke saath.
7. **Import/initial data mein ghalat date se "NaN din pehle"** — date/time/status
   har jagah sanitize, stats negative clamp.
8. **Ready post baghair date ke ban jati thi** — schedule kabhi nahi chalta. Ab
   ready par date lazmi, posted par date na ho to aaj ki lag jati hai.
9. **Composer se seedha posted + recycle par agli copy nahi banti thi** — sirf
   status badalne par banti thi. Ab dono tareeqon se banti hai, dobara edit par
   duplicate nahi.
10. **Template click par draft save nahi hota tha** — programmatic value par input
    event nahi chalta tha. Ab dispatch hota hai. Edit cancel par purana draft bhi
    saaf hota hai.
11. **Outreach duplicate @ ke saath nikal jata tha** — "@brand" aur "brand" ab aik
    hi ginay jatay hain. Jawab ke baad status wapis "sent" karne par date aaj ki
    ho jati hai, warna follow-up foran due dikhta tha.
12. **Analytics save ke baad inputs bhare rehtay thay, followers string save hota
    tha** — ab number save, fields saaf.
13. **Backend address ghalat ho to cryptic error, server latak jaye to koi timeout
    nahi** — ab https lazmi (localhost chhor kar), 30 second timeout, saaf Roman
    Urdu error. Password login ke baad field se saaf. Logout button add.
14. **Server se aya data bina sanitize lag jata tha** — status/recycle/media/date
    ab pull par bhi check hotay hain.
15. **API khali post accept kar leti thi, 2026-02-30 aur 25:99 bhi** — platform
    aur text lazmi, date asal calendar date, time HH:MM validation (tests ke saath).
16. **Bari request par 500 ata tha** — ab 413 saaf jawab.
17. **Scheduler fail post ko har minute dobara try karta tha** — ab 1 ghantay baad
    retry, 3 fail ke baad ruk jata hai, queue mein duplicate rows nahi banti.
18. **MCP create_post khali/ghalat data le leta tha** — platform/text lazmi, date
    aur media check, update status enum check.

## Tests

- Backend: `npm test` — **9/9 pass** (pehle 8, QA fixes wala naya test add).
- Tool aur website ke dono script blocks `node --check` pass.
- Backend saari files `node --check` pass, sitemap XML valid.
- Handler/id/link trace script: koi missing function, element, anchor ya local
  file nahi.

## Sach jo baqi hai

- Asal browser mein visual/mobile check is machine par nahi ho saka, code aur CSS
  parh kar check kiya hai.
- Seedha publish BulkPublish account connect honay par hi chalega, tab tak
  copy-paste hai — website par yehi likha hai.
- Backend live karna Asad ka step hai (Render deploy, BACKEND.md).
