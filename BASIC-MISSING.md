# Basic missing cheezain — product owner audit (2026-12-12)

QA sab theek keh raha tha, lekin ye basic cheezain missing theen. Har feature ka
maqsad likha, phir dekha us maqsad ki sab se basic cheez hai ya nahi.

| # | Feature ka maqsad | Basic cheez jo missing thi | Kyun zaroori | Haal |
|---|---|---|---|---|
| 1 | Post har jagah jaye | Cross-post: composer sirf aik platform, baqi ke liye dobara likho | Buffer/Later ki sab se basic baat; aik caption kai jagah | ✅ Fix: cross-post chips, limit se lamba skip + wajah |
| 2 | Mere accounts | Accounts Asad ke handle hardcode, edit/add hi nahi tha | Naya user apna handle likh hi nahi sakta tha — team-finance wala masla | ✅ Fix: Edit button + apna account add |
| 3 | Photo/video post | Sirf link, phone se photo chunna nahi tha | Mobile user ke paas link nahi hota, photo hoti hai | ✅ Fix: file upload (image 1.5 MB tak) |
| 4 | Video editor ka tool | Post ki qism hi nahi: reel/story/carousel | Reel aur post ka flow alag hai | ✅ Fix: post type selector, queue mein dikhta hai |
| 5 | Schedule | Timezone nahi, waqt kis mulk ka hai pata nahi | Gulf/US client ke liye waqt ghalat jata | ✅ Fix: timezone selector, post ke saath save |
| 6 | Queue | Queue ke waqt (posting slots) nahi, har post ka waqt haath se | Buffer ki pehchan hi queue slots hain | ✅ Fix: slots set karo, "Agla queue time lagao" |
| 7 | Team | Team chorna, workspace rename/delete nahi tha | Banda phansa rehta tha, naam ghalat to hamesha ghalat | ✅ Fix: backend routes + button, akhri owner guard |
| 8 | Account | Backend account delete ka button nahi (API thi, UI nahi) | Apna data mitana basic haq hai | ✅ Fix: password ke saath delete button |
| 9 | Settings/login | Backend login Library ke andar chhupa, nav mein Settings hi nahi | Naya user dhundta reh jata, team/connect wahi se chalta hai | ✅ Fix: nav mein "Settings aur backend login" |
| 10 | Apna data | Saara data saaf karne ka tareeqa nahi | Galat data bhar jaye to shuru se shuru karna basic hai | ✅ Fix: do confirm ke saath reset |

## Flow mein jo ulta tha
- Connect/team ke liye backend login chahiye, lekin login sab se aakhir mein
  Library ke neeche tha. Ab nav se seedha wahan jata hai.
- Composer mein platform chunna pehla step tha, lekin wohi post doosray
  platform par bhejna poora flow dobara tha. Ab aik hi jagah tick hota hai.
- Accounts page sirf note likhne ki jagah thi, account badalna/add karna
  connect page par bhi adhoora tha. Ab accounts yahin se bante/badaltay hain.

## Ab bhi missing hai, sach
- Asal publish aur live analytics: BulkPublish connect ke baad hi hoga,
  code tayyar hai, account Asad ko connect karna hai.
- Inbox ka jawab abhi copy-paste hai, asal app mein seedha nahi jata.
- Bari video upload nahi, link dena parta hai (browser storage ki had).
- Facebook Group manual hai, koi MCP confirm nahi karta.
- Hosted backend nahi, team/sync ke liye Render deploy karna parta hai.
