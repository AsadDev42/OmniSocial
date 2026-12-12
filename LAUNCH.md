# OmniSocial — Launch, sirf Asad ke steps

Code tayyar hai. Neeche sirf woh steps hain jo Asad ko khud karne hain,
tartib se. Har step ke baad **Verify** hai: wo nazar aye to agla step,
na aye to wahin ruk kar masla batao, agay mat barho.

Sach pehle, teen baatein:

- Password, API key aur secret kabhi chat, Git, screenshot ya kisi ko
  nahi bhejne. Password sirf usi site ki apni screen par likhna hai.
- BulkPublish free plan ki had hai: **3 channels, roz 1 post**. Saaray
  accounts aik saath free mein connect nahi hon ge, is liye Step 2 mein
  pehle sab se zaroori channels chuno. Paid plan lena lazmi nahi hai.
- Backend optional hai. Step 3 na karo to tool browser mein poora
  chalta hai, sirf sync, team aur scheduler nahi hon ge.

## Step 1 — GitHub Pages on karo

1. Repo kholo: https://github.com/AsadDev42/OmniSocial
2. **Settings** tab, phir left menu mein **Pages**.
3. "Build and deployment" mein Source: **Deploy from a branch**.
4. Branch: **main**, folder: **/ (root)**, phir **Save**.
5. 1-2 minute ruko.

**Verify:** ye chaaron link khulne chahiyein, 404 nahi ana chahiye:

- Tool: https://asaddev42.github.io/OmniSocial/
- Website: https://asaddev42.github.io/OmniSocial/website/
- Help / Privacy / Terms: `.../OmniSocial/help.html`,
  `.../OmniSocial/privacy.html`, `.../OmniSocial/terms.html`

Purana page dikhe to hard refresh karo (Ctrl+Shift+R). Website ke
footer mein Privacy ke saath **Terms** link bhi nazar ana chahiye.

## Step 2 — BulkPublish account aur har social aik baar OAuth

Poora flow `MCP-CONNECT.md` mein hai, khulasa ye hai:

1. https://app.bulkpublish.com par **free** account banao. Password
   khud set karo, card nahi dena, paid plan nahi lena.
2. Dashboard mein Channels/Accounts mein jao. Free had 3 channels hai,
   is liye pehle sab se zaroori 3 chuno (maslan main Instagram,
   Facebook Page, LinkedIn Page). Baqi baad mein, had ke andar.
3. Har channel par Connect dabao. Platform ki apni login/permission
   screen khulegi — wahi OAuth hai. Wahan login karke permission do.
   Password BulkPublish ya OmniSocial ko nahi jata.
4. Har account sirf **aik baar** connect hota hai. Dobara tab hi
   mangay ga jab platform khud access khatam kar de.
5. Sach wali hadain: Facebook Group abhi manual hai, WhatsApp
   Business sirf message ke liye hai (feed post nahi), Reddit
   BulkPublish ki list mein confirm nahi hai. Tafseel
   `CONNECT-TEAM.md` ke table mein hai.
6. API key Settings/API se lo. Key sirf do jagah jayegi: apni local
   MCP config, aur Step 3 mein Render ke env vars. Kahin aur nahi.
7. OmniSocial tool mein **Connect karo** section mein jo channel asal
   mein connect ho gaya, sirf usi par Connected ka nishaan lagao.
   Jo connect nahi hua, us par nishaan mat lagao.

**Verify:** BulkPublish dashboard mein chunay hue channels connected
nazar ayen, aur assistant se bolo "mere connected social accounts ki
list dikhao" — wahi channels anay chahiyein jo tum ne connect kiye.
List khali aye to pehle dashboard check karo, phir API key local
config mein sahi lagi hai ya nahi, phir assistant restart karo.

## Step 3 — Backend Render par deploy (optional, sync/team/scheduler ke liye)

1. render.com par free account, GitHub se connect karo.
2. **New Web Service**, repo `AsadDev42/OmniSocial`,
   **Root Directory: `backend`**.
3. Build command: `npm install` — Start command: `npm start`.
4. Environment mein pehle ye lazmi vars daalo:

   | Var | Value |
   |---|---|
   | `NODE_ENV` | `production` |
   | `HOST` | `0.0.0.0` (ye na ho to bahar se backend nahi khulega) |
   | `JWT_SECRET` | lambi random string, kam az kam 32 characters |
   | `TOKEN_ENCRYPTION_KEY` | 64 hex characters wali random key. **Kabhi badlo mat**, badli to connected accounts dobara connect mangenge. Password manager mein mehfooz rakho |
   | `CORS_ORIGINS` | `https://asaddev42.github.io` |
   | `TRUST_PROXY` | `1` |

   `PORT` Render khud deta hai, wo set mat karo. Secret bananay ka
   tareeqa `backend/.env.example` mein likha hai.
5. Deploy karo. Address milega, maslan
   `https://omnisocial.onrender.com`.
6. Tool kholo, Library mein Backend walay hissay mein wo address,
   apni email aur password daal kar **Account banao**, phir
   **Data server par bhejo**.
7. Ab publish walay vars add karke dobara deploy karo:

   | Var | Value |
   |---|---|
   | `BULKPUBLISH_API_KEY` | Step 2 wali key, sirf yahan |
   | `BULKPUBLISH_OWNER_USER_ID` | backend mein tumharay user ki id. Pehla account aam tor par `1` hota hai, lekin andazay se mat daalo — login ke baad assistant se id confirm karwa lo. Ye khali ho to scheduler jaan boojh kar koi post publish nahi karta, sab copy-paste rehta hai |

8. Optional vars, sirf zaroorat ho to: `BULKPUBLISH_API_URL`,
   `BULKPUBLISH_CONNECT_URL`, `BULKPUBLISH_REFRESH_URL`,
   `BULKPUBLISH_VERIFY_URL`, `UPLOAD_POST_*`, `ANALYTICS_API_URL`,
   `ANALYTICS_API_KEY`, `AUTH_WEBHOOK_URL`, `AUTH_WEBHOOK_SECRET`.
   `ALLOW_DIRECT_TOKEN` khali rakho. `OMNI_USER_ID` sirf apne
   computer ke MCP ke liye hai, Render par nahi chahiye.
   Poori list `backend/.env.example` mein hai.
9. Apna aur team ke accounts ban janay ke baad
   `ALLOW_REGISTRATION=0` kar ke dobara deploy kar do, taake bahar
   se koi naya account na bana sakay. Note: us ke baad team join
   sirf un ka hoga jin ka account pehle se bana ho.

**Verify:** browser mein `https://<tumhara-address>/health` kholo —
theek jawab ana chahiye. Phir tool mein backend login karke data
bhejo, doosray browser/device par login karke **Server se data lao**
— wahi posts nazar ani chahiyein. Connect walay section mein account
**Connected hai** tab hi lagega jab provider se asal confirm aye;
sirf OK dabane se connected nahi lagta, pending rehta hai — ye
jaan boojh kar hai, jhoota connected nahi dikhaya jata.

**Had yaad rakho:** Render free par disk temporary hai, restart ya
redeploy par SQLite database ur sakta hai. Is liye tool se backup
export karte rehna. Database hamesha mehfooz chahiye to persistent
disk/volume wala rasta hai (`BACKEND.md` mein Fly wala option),
wo faisla aur kharcha tumhara hoga.

## Step 4 — Google Search Console aur Bing mein sitemap

Sitemap ka address:
`https://asaddev42.github.io/OmniSocial/sitemap.xml`
(is mein website, help, privacy aur terms hain).

1. Google Search Console mein property add karo:
   `https://asaddev42.github.io/OmniSocial/` (URL-prefix).
2. Verification ka jo tareeqa mile wo poora karo. HTML file ya meta
   tag wala tareeqa mile to wo code assistant ko de do, file/tag
   lagana assistant ka kaam hai — lekin wo code koi secret nahi hota,
   phir bhi sirf assistant ko do, public jagah nahi.
3. Left menu **Sitemaps** mein `sitemap.xml` likh kar Submit karo.
4. Bing Webmaster Tools mein **Import from Google Search Console**
   sab se asaan hai. Na ho to site add karke wahi sitemap submit karo.

**Verify:** GSC mein sitemap ka status **Success** aye aur discovered
pages mein website/help/privacy/terms nazar ayen. Bing mein bhi
sitemap processed dikhe. Index honay mein kuch din lag saktay hain,
ye guarantee nahi hai — URL Inspection se har page ka haal dekh
saktay ho. Tool wala page (`/OmniSocial/`) jaan boojh kar noindex
hai, wo index nahi hoga, ye ghalti nahi hai.

## Step 5 — Pehli test post

1. Aik aisi post chuno jo asal mein lagani ho, test ke naam par spam
   nahi. Free had roz 1 post hai, is liye pehli post soch kar lagao.
2. Tool mein post likho, **exact account** chuno jo Step 2 mein
   connect hua tha, waqt 10-15 minute aagay rakho, status **ready**
   karo. Backend chal raha ho to data server par bhej do.
3. Waqt guzarnay do. Backend scheduler har minute check karta hai.

**Verify:** platform par ja kar asal post dekho — sahi account, sahi
caption, sirf aik dafa lagi ho. Tool ki queue mein post **posted**
nazar ani chahiye. Agar post copy-paste mein reh jaye to queue mein
wajah likhi ati hai (key nahi, owner id nahi, ya account connected
nahi) — wajah parh kar wahi step theek karo, dobara post mat lagao
warna duplicate ho sakta hai. Backend na ho to yehi test copy-paste
se karo: caption copy karke khud lagao, status posted kar do.

## Step 6 — Team invite

Backend login lazmi hai, baghair backend ke team nahi chalti.

1. Tool mein **Meri team** section kholo. Workspace pehle login par
   khud ban jata hai.
2. **Banda add karo** mein us ki email aur role chuno. Naye bande ko
   pehle **editor** rakho; admin sirf usay do jis par poora bharosa ho.
3. **Invite karo**. Token sirf aik baar screen par ayega — sirf usi
   bande ko bhejo (WhatsApp ya email), public jagah nahi. Token
   7 din mein expire ho jata hai.
4. Wo banda apni email se backend account bana kar login kare
   (Step 3 mein registration band kar diya ho to account pehle se
   bana hona chahiye), Team section mein workspace number aur token
   daal kar **Team join karo**.

**Verify:** members list mein banda sahi role ke saath nazar aye.
Phir asal test: editor aik post **review** mein bheje, tum admin/owner
se usay **ready** karo — editor khud approve nahi kar sakta, backend
rok deta hai. Kisi ko hatana ho to members list se remove karo,
access usi waqt band ho jata hai.

## Launch ho gaya jab ye sab tick ho jaye

- [ ] Pages live: tool, website, help, privacy, terms khul rahay hain
- [ ] BulkPublish free account, zaroori channels OAuth se connected
- [ ] API key sirf local config aur Render env mein hai, Git mein nahi
- [ ] (Optional) Render backend `/health` theek, tool se sync ho raha hai
- [ ] GSC aur Bing mein sitemap Success/processed
- [ ] Pehli asal post sahi account par, aik dafa, queue mein posted
- [ ] (Optional) Team member join, editor review → owner ready test pass
- [ ] Tool se pehla backup export karke mehfooz jagah rakha hai
