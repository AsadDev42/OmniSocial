# OmniSocial — Onboarding (naye user ke liye)

Assalam-o-Alaikum. OmniSocial mein khush amdeed. Ye guide tumhein pehle
din se chalana sikha degi: account connect, pehli post, schedule,
outreach aur analytics. Har step chhota hai, kul mila kar 15-20 minute.

## Step 0 — Tool kholo (1 minute)

1. `index.html` browser mein kholo (ya GitHub Pages wali link jab live ho)
2. Left sidebar mein saaray sections hain: Aaj ka haal (dashboard),
   Post likho, Posts ki line (queue), Mahina (calendar), Brands ko DM
   (outreach), Mere accounts, Connect karo, Number aur growth
   (analytics), Meri team, Save ki hui cheezain (library). Tool mein
   Agents section nahi hai, agent teams ka plan website/AGENTS.md par hai
3. Koi login nahi chahiye. Data tumharay browser mein save hota hai

> Note: browser badlo ya data saath le jana ho to Library se Export kar
> lo, naye browser mein Import kar do.

## Step 1 — Accounts connect karo (5-10 minute, optional)

Connect lazmi nahi hai. Baghair connect bhi post likhna, queue, calendar, outreach aur analytics sab chalta hai, publish copy-paste se hota hai. Connect sirf seedha publish ke liye hai.

Asli publish/schedule ke liye accounts BulkPublish (free) se connect
hotay hain. Poori tafseel MCP-CONNECT.md mein hai, short version ye hai:

1. Tool mein **Connect Accounts** section kholo
2. Har platform ke card par **BulkPublish par Connect Karo** button hai,
   wo tumhein https://app.bulkpublish.com le jayega
3. Wahan free account banao (email se, card nahi chahiye)
4. Instagram, LinkedIn, Facebook, YouTube, TikTok, X, Threads aik aik
   karke OAuth se connect karo — password OmniSocial ko kabhi nahi dena,
   login sirf platform ki apni screen par hota hai
5. Wapis OmniSocial ke Connect Accounts section mein aao aur har
   platform ka checkbox **Connected** ka checkbox laga do, taake checklist
   save ho jaye
6. Agar AI assistant (Muse/Antigravity) se bhi chalana hai to
   MCP-CONNECT.md follow karke API key apni local `mcp.local.json` mein daalo (repo wali `mcp.json` mein BulkPublish hai hi nahi)

> Connect kiye baghair bhi tool chalta hai: post likho, queue mein rakho,
> copy karke khud platform par paste kar do. Abhi yehi asal tareeqa hai.
> Connect karnay ke baad AI assistant seedha publish/schedule kar sakega.
> BulkPublish free plan par roz 1 post ki had hai, ye yaad rakho.

## Step 2 — Pehli post likho (2 minute)

1. Sidebar se **Post Likho** kholo
2. Platform chuno (masalan Instagram), date aur time set karo
3. Caption likho — neeche character count aur us platform ki limit
   nazar ayegi (X 280, Threads 500, Instagram 2200, LinkedIn 3000)
4. Photo/video ka link hai to media walay box mein daal do
5. Status **Draft** rakho agar abhi tayyar nahi, **Ready** agar post
   karnay ke liye tayyar hai
6. **Queue Mein Daalo** dabao — post save ho gayi

Shortcut: neeche caption templates hain (Reel hook, Before / after,
Client ka result, Tutorial, LinkedIn post, Slots wali post). Kisi par click karo, wo
composer mein aa jayega, phir apnay hisaab se badal lo.

Sab platforms par aik saath bhejna hai to **Sab Platforms Ke Liye Copy**
dabao — har platform ki limit ke hisaab se caption copy ho jayega.

## Step 3 — Schedule aur calendar (2 minute)

1. Post likhtay waqt date + time dena hi schedule hai
2. **Calendar** section mein poora mahina nazar aata hai, har din ki
   posts chips ki shakal mein, aaj ka din highlight hota hai
3. **Queue** mein search aur status filter se koi bhi post dhundo,
   edit karo, duplicate karo, ya status badlo (draft → review → ready → posted)
4. Dashboard par agli posts aur Pakistan ke best post times hamesha
   nazar aate hain:
   - Instagram Reels 7-9 PM, LinkedIn Tue-Thu 9-11 AM,
     Facebook 1-3 PM, YouTube Shorts 6-8 PM, TikTok 7-10 PM,
     X 12-2 PM, Threads 8-10 AM
5. Weekly content plan bhi Calendar mein hai: Monday tutorial reel,
   Tuesday LinkedIn + design, Wednesday before/after, waghera

MCP connect ho jaye to AI assistant ko bolo: "kal 9 baje Instagram aur
LinkedIn par ye post schedule karo" — wo BulkPublish se schedule kar dega.
Tab tak schedule ka matlab hai: post queue/calendar mein tayyar, waqt par
copy karke khud paste karna hai.

## Step 4 — Brand outreach (roz ka kaam)

1. **Outreach** section kholo
2. Brand ka @username likho, kis account se bheja (@pixel_2tech ya
   @asadf_creations) chuno, **Add Karo** dabao
3. Status ka matlab:
   - **sent** — pehla DM bhej diya
   - **followup** — pehla follow-up bhej diya
   - **followup2** — doosra follow-up bhej diya
   - **replied** — brand ne jawab diya
   - **closed** — baat band, ab follow-up nahi
4. Tool khud yaad dilata hai: day 3+ par follow-up due, day 7+ par
   doosra follow-up due. Us ke baad ruk jao
5. Rules yaad rakho: sirf brands/companies, influencers nahi; DM English
   mein, "Hello" se shuru, koi double dash nahi; conversation General
   tab mein rakho, Primary mein nahi

## Step 5 — Analytics dekho (haftay mein aik dafa)

1. **Analytics** section kholo
2. Platform chuno, followers aur pichlay 7 din ki reach likho, **Save**
3. Bar graph se growth nazar ayegi ke konsa platform barh raha hai
4. **Accounts** section mein har account ke followers/note bhi save
   kar saktay ho

## Step 6 — Library ka faida uthao

- **Hashtag Bank** — video editing, design, Pixel2Tech, AI video,
  freelance ke ready hashtag sets, click = copy
- **AI Prompt Bank** — caption writer, content ideas, LinkedIn post,
  outreach DM ke ready prompts, click = copy
- **Data Backup** — Export se backup download, Import se wapis

## Pehle haftay ka simple plan

- Din 1: accounts connect, checklist tick, pehli post queue mein
- Din 2-3: weekly plan ke hisaab se 3 posts ready karo
- Din 4: outreach mein 10 brands add karo
- Din 7: analytics mein followers/reach likho, haftay ka haal dekho

## Optional: backend sync (lazmi nahi)

Tool baghair backend ke browser mein chalta hai, lekin team/workspace,
asal connection status, server sync, scheduler publish queue aur client
share link backend ke baghair nahi chaltay. Agar data doosray device par
bhi chahiye to optional backend hai (BACKEND.md): backend chalao/deploy
karo, phir tool ki Library mein us ka address, email aur password daal
kar login karo, "Data server par bhejo" se sync ho jayega. Backend band
ho to tool localStorage par chalta rehta hai, upar walay backend walay
feature band rehtay hain.

## Masla ho to

- Post nazar nahi aa rahi? Queue mein search/filter check karo
- Data ghayab lag raha hai? Wahi browser use karo jahan pehle tha,
  ya backup Import karo
- Publish nahi ho raha? Seedha publish abhi hai hi nahi, copy-paste
  wala tareeqa use karo. MCP ke liye Connect Accounts checklist aur
  MCP-CONNECT.md ke steps check karo
- Kuch aur? README.md aur PRODUCT.md mein poori tafseel hai
