# OmniSocial Security

OmniSocial default mein aik static tool hai: koi server lazmi nahi, koi
account lazmi nahi, koi tracking nahi. Data tumharay browser ke
localStorage mein rehta hai. Aik optional backend bhi hai (`backend/`);
sirf jab tum khud us ka address daal kar login karo tab data wahan jata
hai. Backend na chalao to kuch bhi browser se bahir nahi jata.

## Kya check kiya gaya (2026-12-12 final sweep)

- **XSS**: har user input render se pehle escape hota hai (`& < > " '` sab).
  Post text, comment, brand, platform, date, notes, bio links sab escaped hain.
- **Link safety**: sirf `http:` aur `https:` links clickable bante hain.
  `javascript:` aur `data:` walay link render hi nahi hote.
- **Import validation**: backup file 2 MB tak, JSON type check, har record
  sanitize hota hai (status whitelist, id numeric, lambai ki had, sirf safe links).
  Kharab ya banayi hui backup file se script nahi chal sakta.
- **Secrets**: repo mein koi API key, password ya token nahi hai.
  Tracked `mcp.json` mein koi key hai hi nahi aur BulkPublish server bhi
  nahi hai (sirf apna OmniSocial, Upload-Post, PostFast). BulkPublish ki
  asli key sirf `mcp.local.json` mein daalo (`mcp.local.json.example` se
  copy karke), wo gitignore mein hai, Git mein kabhi nahi jati.
- **CSP**: dono pages par Content-Security-Policy meta hai, bahir ka script
  aur object band hai, form sirf apni site par submit ho sakta hai.
  Website ka `connect-src 'self'` hai, wo kahin phone nahi karti. Tool ka
  `connect-src` https aur localhost ki ijazat deta hai taake optional
  backend se baat ho sakay; backend address tum khud daaltay ho, tool
  khud kahin connect nahi hota.
- **External links**: sab `target="_blank" rel="noopener noreferrer"` ke saath.
- **Referrer**: `strict-origin-when-cross-origin`.
- **Tracking**: koi analytics, cookie ya pixel nahi.
- **Load-time sanitize**: purana ya kharab localStorage load par bhi wahi
  whitelist/safe-link check se guzarta hai jo import par lagta hai.
- **Service worker** (cache v74): sirf apni site ki app-shell files cache
  karta hai (offline ke liye), sirf kamyab (ok) jawab cache hota hai,
  backend API (`/api/`) aur health check kabhi cache nahi hotay aur unhein
  haath bhi nahi lagata, bahir ki request ko bhi nahi. Data kahin nahi bhejta.
- **Passwords**: OmniSocial kabhi social password nahi mangta. Account connect
  sirf platform ki apni OAuth screen se hota hai (BulkPublish waghera ke zariye).

## Optional backend ki security

- Password scrypt hash mein save hota hai, plain kabhi nahi. Login par
  JWT token milta hai (7 din), secret sirf backend ki `.env` mein hai.
- Tool token browser ke localStorage (`sm-backend`) mein rakhta hai.
  Sach ye hai ke localStorage wala token usi browser mein chalnay wala
  koi bhi script parh sakta hai; is liye token 1 din mein expire hota
  hai aur Backend logout ya password badalna server par bhi puranay
  saaray token band kar deta hai (token_version). Password bhool jao
  to server par `node src/reset-password.js email` chalao.
- Har query prepared statement hai, input validation har field par hai,
  rate limit hai (auth 20/15 minute, API 300/minute per IP), CORS sirf
  allowlist origins ko hai.
- `.env` aur database file Git mein kabhi nahi jatay (`.gitignore`).
- Backend address https lazmi hai (localhost chhor kar), taake password
  aur token raste mein na parhay ja sakain.

## Hadain (sach wali baat)

- GitHub Pages par security headers (X-Frame-Options waghera) host ke haath mein
  hain, meta CSP us ka badal nahi hai, ye had saaf likhi hai (issue 91).
  Custom domain/host par jao to ye headers lagao: X-Frame-Options DENY,
  X-Content-Type-Options nosniff, Referrer-Policy strict-origin-when-cross-origin,
  Permissions-Policy camera/microphone/geolocation band. Backend API par ye
  headers pehle se lagtay hain.
- localStorage usi browser mein hai. Browser data saaf kiya to data gaya,
  is liye Settings se backup export karte raho. Optional backend par sync
  kiya ho to data wahan bhi hai, lekin backend deploy karna aur us ki
  hifazat tumhari zimmedari hai.
- Apni machine par koi aur script chal raha ho to wo localStorage parh sakta
  hai, ye har browser tool ki had hai.

## Masla mile to

GitHub repo par issue kholo: https://github.com/AsadDev42/OmniSocial

## 2026-12-19 deep-fix design pass (cache v60)

- Inbox aur Settings asal alag sections ban gaye; Library sirf
  hashtags/prompts/links/CSV hai. Koi naya data rasta nahi khula,
  wahi localStorage keys, wahi backend endpoints.
- Destructive buttons (Delete, Clear all data, Delete backend
  account, Disconnect) ab red hain taake galti se click na ho.
- File picker styled label hai; file wahi purani 1.5 MB had aur
  type check se guzarti hai. Inline style nahi, CSP waisi hi hai.

## 2026-12-19 Today purana design wapas + spacing system (cache v61)
- Today ke purane KPI cards wapas (bara number, right-top ring/bars,
  rang wali top strip), AI assistant Today ke top par wapas.
- Count-up bug fix: "0/22" ab 22 nahi banta.
- Har select custom chevron right inset 14px, padding-right 42px,
  label-control gap 8px. Analytics design nahi chheda, logo PR116 wala hi hai.

## 2026-12-19 Heading sajawati line hata di (cache v62)
- Asad: Today text ke neeche line AI slop hai. Page title aur section title ki accent bars app aur website se hata dein. 419 tests.

## 2026-12-19 Modern animation + asal GSAP library (cache v64)
- GSAP 3.12.5 core `vendor/gsap.min.js` mein vendor hai (CDN nahi, CSP
  `script-src 'self'` waisa hi hai, koi bahar ki request nahi).
  License header file mein hai, tafseel `vendor/README.md`.
- Animation sirf transform/opacity par hai, reduced-motion par band,
  library load na ho to content seedha solid dikhta hai.
