# OmniSocial Security

OmniSocial aik static tool hai: koi server nahi, koi account nahi, koi tracking nahi.
Data sirf tumharay browser ke localStorage mein rehta hai.

## Kya check kiya gaya (2026-12-12 final sweep)

- **XSS**: har user input render se pehle escape hota hai (`& < > " '` sab).
  Post text, comment, brand, platform, date, notes, bio links sab escaped hain.
- **Link safety**: sirf `http:` aur `https:` links clickable bante hain.
  `javascript:` aur `data:` walay link render hi nahi hote.
- **Import validation**: backup file 2 MB tak, JSON type check, har record
  sanitize hota hai (status whitelist, id numeric, lambai ki had, sirf safe links).
  Kharab ya banayi hui backup file se script nahi chal sakta.
- **Secrets**: repo mein koi API key, password ya token nahi hai.
  `mcp.json` mein sirf placeholder `YAHAN_APNI_KEY_DAALO` hai. Asli key sirf
  apni machine ki local copy mein daalo, Git mein kabhi nahi.
- **CSP**: dono pages par Content-Security-Policy meta hai, bahir ka script,
  object aur form submit band hai. `connect-src 'none'`, tool kahin phone nahi karta.
- **External links**: sab `target="_blank" rel="noopener noreferrer"` ke saath.
- **Referrer**: `strict-origin-when-cross-origin`.
- **Tracking**: koi analytics, cookie ya pixel nahi.
- **Load-time sanitize**: purana ya kharab localStorage load par bhi wahi
  whitelist/safe-link check se guzarta hai jo import par lagta hai.
- **Service worker**: sirf apni site ki files cache karta hai (offline ke
  liye), bahir ki request ko haath nahi lagata, data kahin nahi bhejta.
- **Passwords**: OmniSocial kabhi social password nahi mangta. Account connect
  sirf platform ki apni OAuth screen se hota hai (BulkPublish waghera ke zariye).

## Hadain (sach wali baat)

- GitHub Pages par security headers (X-Frame-Options waghera) host ke haath mein
  hain, meta CSP us ka badal nahi hai. Clickjacking ka risk is tool ke liye
  kam hai kyun ke koi login ya paisa is mein nahi hai.
- localStorage usi browser mein hai. Browser data saaf kiya to data gaya,
  is liye Library se backup export karte raho.
- Apni machine par koi aur script chal raha ho to wo localStorage parh sakta
  hai, ye har browser tool ki had hai.

## Masla mile to

GitHub repo par issue kholo: https://github.com/AsadDev42/OmniSocial
