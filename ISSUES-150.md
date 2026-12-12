# OmniSocial — 150 Issues / Improvements

Agent 1, 40-agent sequential cycle. Tarih: 2026-12-12. Sirf list hai, is pass mein kuch fix nahi kiya gaya.
Tareeqa: tool (`index.html`, 2162 lines), website (`website/index.html`), backend (`backend/src/*`, `backend/mcp-server.js`, tests), `design-tokens.css`, PWA files aur saari .md docs parh kar likha hai.
Sach wala hisaab: kul 150 — asal bug/ghalti/tuta ya adhoora flow (BUG) 54, value wali behtari (IMP) 96. Ginati file ke akhir mein bhi hai. Jo cheez pehle se theek hai, wo issue nahi banayi.
Har line: number, aspect tag, BUG/IMP, masla aik line, fix ki tajweez aik line, checkbox.

## Design (1–12)

- [x] 1. [Design][IMP] Masla: Aik accent ka wada kamzor hai, primary button safed/kala hai aur status ke 5 alag rang (violet, blue, amber, green, red) har jagah hain. Fix: Aik accent ko asal primary action par lao, status rang sirf chhoti nishani tak rakho. **(Cycle 6 mein fix)**
- [x] 2. [Design][BUG] Masla: Tokens mein `--control-height`, `--button-height`, `--input-height`, `--nav-row-height` bane hain lekin tool/website mein istemal hi nahi hotay, heights 32/34/36/40px hardcode hain. Fix: Har control ki height token se lo, hardcode hatao. **(Cycle 5 mein fix)**
- [x] 3. [Design][BUG] Masla: `--color-border-control` (3:1 wala gehra border) bana hai lekin inputs ab bhi halka `--color-border` istemal karte hain. Fix: Input/select/textarea ka border control token par karo. **(Cycle 5 mein fix)**
- [x] 4. [Design][IMP] Masla: Tool mein 65 inline `style="..."` hain, design system ke bahar chhoti chhoti sajawat har jagah hai. Fix: Dohraye janay walay inline style class bana kar CSS mein le jao. **(Cycle 7 mein fix)**
- [x] 5. [Design][IMP] Masla: Live preview ki CSS tool aur website dono mein alag alag copy hai, aik jagah badlo to doosri purani reh jati hai. Fix: Preview CSS aik shared file mein rakho, dono wahi parhein. **(Cycle 6 mein fix)**
- [x] 6. [Design][BUG] Masla: Light theme on ho tab bhi `theme-color`, manifest aur favicon dark rang par rehte hain, browser chrome theme se mel nahi khata. Fix: Theme badaltay hi theme-color bhi badlo, manifest ke liye light rang socho. **(Cycle 4 mein fix)**
- [x] 7. [Design][IMP] Masla: Dashboard ki side rail mein 19 platforms ke best times ki lambi list hai, asal kaam (agli posts, due) se zyada jagah leti hai. Fix: Sirf roz walay 5–7 platform dikhao, baqi "saaray dekho" ke peeche rakho. **(Cycle 5 mein fix)**
- [x] 8. [Design][IMP] Masla: Connect list mein 19 rows aik jaisi hain, connected pehle nahi atay aur group heading nahi, haal aik nazar mein samajh nahi ata. Fix: Connected pehle, phir reconnect walay, phir baqi, group headings ke saath. **(Cycle 5 mein fix)**
- [x] 9. [Design][BUG] Masla: Preview avatar par safed initials halke platform rangon (Snapchat peela, TikTok halka neela) par parhay nahi jatay. Fix: Halke rangon par gehra text rakho ya avatar rang gehra karo. **(Cycle 5 mein fix)**
- [x] 10. [Design][IMP] Masla: Followers chart har platform ko aik hi scale par rakhta hai, bara platform chhotay ko bilkul daba deta hai aur growth nazar nahi ati. Fix: Har platform ki apni growth line ya pichlay record se farq bar banao. **(Cycle 6 mein fix)**
- [x] 11. [Design][BUG] Masla: Calendar chip har caption ke akhir mein "…" lagata hai, chhoti caption par bhi, jaisay text kata ho. Fix: "…" sirf tab lagao jab caption asal mein 28 characters se lambi ho. **(Cycle 2 mein fix)**
- [x] 12. [Design][IMP] Masla: Dashboard ke 4 number (ready, due, draft, review) mein connected accounts ya publish queue ka haal nahi, asal sehat chhupi rehti hai. Fix: Aik number connected/reconnect ya queue fail ka bhi rakho. **(Cycle 5 mein fix)**

## UX (13–26)

- [x] 13. [UX][BUG] Masla: Composer mein date, time, status, media aur pehla comment walay khaanay templates aur bulk walay hissay ke baad atay hain, khaas kar mobile par schedule karna lamba safar hai. Fix: Settings walay khaanay caption ke foran baad rakho, templates/bulk sab se neeche. **(Cycle 6 mein fix)**
- [x] 14. [UX][BUG] Masla: Preview platform ke 19 tabs ki bheer hai, REQUIREMENTS mein select se badalna likha tha lekin tabs hi banay. Fix: Chuna hua platform pehle dikhao, baqi aik select se badlo. **(Cycle 6 mein fix)**
- [x] 15. [UX][IMP] Masla: Composer chips mein sirf 7 aam platform hain, baqi 12 "Saaray 19" ke peeche chhupay hain aur chuna hua ghair-aam platform chip ban kar ajeeb lagta hai. Fix: Aakhri istemal walay platform chips mein yaad rakho. **(Cycle 6 mein fix)**
- [x] 16. [UX][BUG] Masla: Connect list mein search aur status filter nahi hai, REQUIREMENTS 16 mein dono lazmi likhay thay. Fix: Search box aur Connected/Reconnect/Baqi filter lagao. **(Cycle 3 mein fix)**
- [x] 17. [UX][IMP] Masla: "Mere accounts" mein 22 rows hain lekin group ya connected status se filter nahi, sirf search hai. Fix: Platform group aur connected haal se filter lagao. **(Cycle 6 mein fix)**
- [x] 18. [UX][BUG] Masla: Team mein workspace badalne ka koi tareeqa nahi, load hamesha pehla workspace uthata hai, naya banaya hua reload par ghayab lagta hai. Fix: Workspace select lagao aur chuna hua yaad rakho. **(Cycle 3 mein fix)**
- [x] 19. [UX][IMP] Masla: Invite token haath se copy karke bhejna parta hai, expiry, dobara bhejna ya invite cancel karna UI mein nahi. Fix: Copy button, expiry tareekh aur invite cancel ka button do. **(Cycle 5 mein fix)**
- [x] 20. [UX][BUG] Masla: Audit log ka API bana hai lekin tool mein kahin dikhta hi nahi, connect/invite/approve ka record user dekh nahi sakta. Fix: Team section mein audit log ki saaf list lagao. **(Cycle 3 mein fix)**
- [x] 21. [UX][IMP] Masla: Backend login Library ke sab se neeche chhupa hai, Team aur Connect se wahan janay ka seedha button nahi, sirf jumla likha hai. Fix: Team/Connect ke khali haal mein "Backend login karo" button do jo seedha wahan le jaye. **(Cycle 3 mein fix)**
- [x] 22. [UX][BUG] Masla: Onboarding ka "account connect karo" qadam local tick lagtay hi done ho jata hai, asal connection check nahi hota. Fix: Backend mode mein asal connection, local mode mein saaf likho ke ye sirf nishaan hai. **(Cycle 4 mein fix)**
- [x] 23. [UX][IMP] Masla: "Status badlo" aik click mein posted ko wapis draft kar deta hai, undo nahi aur recycle copy ka hisaab ulajh sakta hai. Fix: Status badalne par undo toast do, posted se wapis janay par confirm lo. **(Cycle 6 mein fix)**
- [x] 24. [UX][BUG] Masla: Outreach status cycle "Band" ke baad wapis "DM gaya" par ja kar tareekh aaj ki kar deta hai, purani history mit jati hai. Fix: Cycle band par rukay, dobara shuru karna alag button se confirm ke saath ho. **(Cycle 2 mein fix)**
- [x] 25. [UX][IMP] Masla: Bulk "Ready karo" mein aik post ki date na ho to saari ruk jati hain, konsi post masla hai ye nahi bataya jata. Fix: Date wali ready kar do, baghair date wali gin kar batao. **(Cycle 2 mein fix)**
- [x] 26. [UX][IMP] Masla: Command palette sirf aakhri 60 posts dhundta hai aur connect/team/backend ke actions is mein nahi hain. Fix: Saari posts search karo aur aam actions bhi palette mein dalo. **(Cycle 3 mein fix)**

## Copy (27–34)

- [x] 27. [Copy][BUG] Masla: Website "in one file" kehti hai lekin tool ke saath design-tokens.css, manifest, service worker aur icons bhi hain, dawa sach nahi. Fix: Copy badlo, maslan "one small tool, no install" jaisi sach wali baat likho. **(Cycle 3 mein fix)**
- [x] 28. [Copy][BUG] Masla: Website kehti hai "I don't run a server for this tool" lekin tool mein backend login, team aur connect ka poora system hai, naya user ulajhta hai. Fix: Saaf likho ke server optional aur apna chalana parta hai, default mein nahi hai. **(Cycle 3 mein fix)**
- [x] 29. [Copy][BUG] Masla: Hero "my 10 social accounts" kehta hai jabke tool mein 22 account rows aur 19 platform types hain, ginati mel nahi khati. Fix: Aik hi sach wali ginati har jagah rakho. **(Cycle 3 mein fix)**
- [x] 30. [Copy][IMP] Masla: Competitor qeematein (Buffer $60, Later $18.75 waghera) baghair source link ke hain, parhne wala jaanch nahi sakta. Fix: Har qeemat ke saath source link aur check ki tareekh lagao. **(Cycle 6 mein fix)**
- [x] 31. [Copy][IMP] Masla: Best times "Pakistan" ke naam par har platform ke liye andazay se likhay hain, koi source ya apna data nahi. Fix: Source likho ya saaf kaho ke ye aam andaza hai, apnay analytics se badlo. **(Cycle 4 mein fix)**
- [x] 32. [Copy][IMP] Masla: Templates mein "sirf 3 slots baqi hain" aur "client ka result" jaisi bani banayi baatein hain jo har dafa sach nahi hotin. Fix: Templates ko khali khaka rakho, jhooti kami ya result wala jumla hatao. **(Cycle 3 mein fix)**
- [x] 33. [Copy][IMP] Masla: Tool ki zuban mili juli hai, kahin Roman Urdu (Post likho, Connect karo) kahin sirf English (Dashboard, Queue, Library, Agent teams). Fix: Aik usool banao, section naam ya sab Roman Urdu ya sab aam English. **(Cycle 6 mein fix)**
- [x] 34. [Copy][IMP] Masla: Connect section ke upar 6 line ka lamba paragraph hai, asal kaam (connect button) neeche dab jata hai. Fix: Do line mein baat kaho, tafseel guide ke link par rakho. **(Cycle 4 mein fix)**

## AI look (35–40)

- [x] 35. [AI look][IMP] Masla: "Agent teams" section product ke andar Asad ke apnay kaam ki report lagta hai, doosray user ke liye is ka faida nahi. Fix: Ya isay asal feature banao ya tool se hata kar sirf website/docs mein rakho. **(Cycle 6 mein fix)**
- [x] 36. [AI look][IMP] Masla: "The Agency ke 271 agents" wala dawa tool aur website dono par hai, user ko is se koi kaam nahi milta. Fix: Ginati hatao, jo asal mein hota hai wahi likho. **(Cycle 3 mein fix)**
- [x] 37. [AI look][IMP] Masla: Hashtag sets aur AI prompts aam si bani banayi list hai, har user ke liye aik jaisi, apna set banana nahi ata. Fix: Apna hashtag set/prompt add aur edit karne do. **(Cycle 6 mein fix)**
- [x] 38. [AI look][IMP] Masla: Har platform ka preview aik hi card hai, YouTube ka title, Pinterest ka board, Reddit ka subreddit jaisi asal shaklein nahi dikhtin. Fix: Kam az kam baray platforms ke preview mein un ki asal khaas cheez dikhao. **(Cycle 6 mein fix)**
- [x] 39. [AI look][IMP] Masla: Website demo mein bakery, skincare aur jewellery ki banayi hui kahaniyan hain, "example data" likha hai phir bhi marketing wali feel ati hai. Fix: Demo mein asal tool jaisi saadi misaal rakho, kahani wali tafseel hatao. **(Cycle 6 mein fix)**
- [x] 40. [AI look][IMP] Masla: Har jagah ginati wala dawa hai (19 platforms, 45 endpoints, 35 tests), ye parhne walay ke kaam ki baat nahi, robotic lagta hai. Fix: User wali jagah faida likho, ginati sirf docs mein rakho. **(Cycle 7 mein fix)**

## Buttons (41–48)

- [x] 41. [Buttons][BUG] Masla: Connect par handle wala prompt cancel kar do tab bhi provider ki site khul jati hai aur confirm ata hai. Fix: Prompt cancel ho to wahin ruk jao, kuch na kholo. **(Cycle 2 mein fix)**
- [x] 42. [Buttons][IMP] Masla: Tool mein 11 confirm aur 1 prompt hai, browser ke puranay dabay design system se bilkul alag lagtay hain. Fix: Aik apna confirm dialog banao jo theme ke saath chale. **(Cycle 7 mein fix)**
- [x] 43. [Buttons][BUG] Masla: Post ke "Aur" menu mein Esc, arrow keys aur focus wapis button par ana nahi hai, bahar click par aria-expanded bhi purana reh jata hai. Fix: Menu keyboard se band ho, focus wapis aye, aria hamesha sahi rahe. **(Cycle 4 mein fix)**
- [x] 44. [Buttons][BUG] Masla: Queue drag handle sirf mouse se chalta hai, touch par drag nahi hota aur handle screen reader se chhupa hai. Fix: Touch drag lagao ya upar/neeche button ko asal rasta banao aur wazeh karo. **(Cycle 6 mein fix)**
- [x] 45. [Buttons][BUG] Masla: Calendar din button ke andar draggable chip hai, keyboard se chip wali post khul hi nahi sakti. Fix: Chip ko alag button banao jo post kholay, drag us ke saath rakho. **(Cycle 4 mein fix)**
- [x] 46. [Buttons][IMP] Masla: Theme button par "Light theme" likha hai, samajh nahi ata ye haal hai ya dabane se hoga. Fix: Label aisa rakho jo action saaf bataye, maslan "Light theme karo". **(Cycle 2 mein fix)**
- [x] 47. [Buttons][IMP] Masla: "Sab platforms ke liye copy" 19 versions aik saath clipboard mein daal deta hai, pehle dekhna ya chand platform chunna nahi ata. Fix: Copy se pehle chhoti preview aur platform chunne ka mauqa do. **(Cycle 6 mein fix)**
- [x] 48. [Buttons][BUG] Masla: Connect, invite aur backend walay button dabane ke baad band nahi hotay, do dafa click se do request ja sakti hain. Fix: Kaam chaltay hue button disable karo aur haal dikhao. **(Cycle 4 mein fix)**

## Flows (49–60)

- [x] 49. [Flows][BUG] Masla: Post sirf aik platform ke liye banti hai aur 4 Instagram accounts mein se konsa, ye chunna hi nahi ata, preview hamesha @pixel_2tech dikhata hai. Fix: Account chunna lazmi karo, preview usi account ka bane. **(Cycle 3 mein fix)**
- [x] 50. [Flows][BUG] Masla: Team approval ka flow tool se chalta hi nahi, composer post ke saath workspace kabhi bhejta hi nahi, editor/admin wala hisaab sirf API mein hai. Fix: Composer mein workspace chunna aur approval status tool se chalao. **(Cycle 3 mein fix)**
- [x] 51. [Flows][BUG] Masla: Backend connect mein OAuth asal mein hua ya nahi, ye check nahi hota, user OK dabaye to "connected" lag jata hai. Fix: Provider se asal callback ya account check ke baad hi connected lagao. **(Cycle 3 mein fix)**
- [x] 52. [Flows][BUG] Masla: Aik platform ke kai account (4 Instagram) connect list mein aik hi row mein atay hain, doosra account dikhta hi nahi aur disconnect bhi sirf pehla hota hai. Fix: Har account ki alag row rakho, handle ke saath. **(Cycle 3 mein fix)**
- [x] 53. [Flows][BUG] Masla: Publish queue tool mein kahin dikhti nahi, post copy-paste ya fail ho jaye to user ko pata hi nahi chalta. Fix: Queue ka haal dashboard ya Queue section mein dikhao, fail par wajah ke saath. **(Cycle 3 mein fix)**
- [x] 54. [Flows][BUG] Masla: Purani ready posts jin ki date guzar chuki hai, BulkPublish key lagtay hi saari aik saath publish honay lagengi. Fix: Bohat purani due post ko pehle confirm mango ya copy-paste mein rakho. **(Cycle 4 mein fix)**
- [x] 55. [Flows][IMP] Masla: Recycle wali post ki agli copy draft mein lagti hai lekin poori series rokna, badalna ya dekhna nahi ata. Fix: Recycle series ki list aur rokne ka button do. **(Cycle 6 mein fix)**
- [x] 56. [Flows][IMP] Masla: Outreach mein brand ki website ka masla, note, jawab ki tafseel aur agli karwai likhne ki jagah nahi, aur "kis account se" sirf 2 account hain. Fix: Note/masla/jawab walay khaanay aur saaray outreach account lagao. **(Cycle 6 mein fix)**
- [x] 57. [Flows][IMP] Masla: Analytics sirf aaj ka record leta hai, purani tareekh ka number dalna ya ghalat record theek karna nahi ata, aur hisaab platform par hai account par nahi. Fix: Tareekh chunna, record edit aur account wise hisaab lagao. **(Cycle 6 mein fix)**
- [x] 58. [Flows][IMP] Masla: Import poora data badal deta hai, merge ya pehle farq dekhna nahi ata, aur library ke apnay set, theme aur backend setting backup mein atay hi nahi. Fix: Import se pehle farq dikhao, backup mein saari setting shamil karo. **(Cycle 6 mein fix)**
- [x] 59. [Flows][IMP] Masla: Data sirf browser mein hai lekin backup yaad dilana ya khud export karna nahi hai, browser saaf ho to sab gaya. Fix: Aakhri backup ki tareekh dikhao aur waqt par yaad dilao. **(Cycle 5 mein fix)**
- [x] 60. [Flows][BUG] Masla: Calendar mein guzri hui tareekh par click karne se usi purani date ki post banti hai aur best time pehle se lagi time ko bhi badal deta hai. Fix: Purani date par warning do, lagi hui time khud na badlo. **(Cycle 4 mein fix)**

## Backend (61–80)

- [x] 61. [Backend][BUG] Masla: Sync mein accounts ke naam "Instagram — Asad" jaisay jatay hain jo backend ki platform list mein nahi, is liye "Data server par bhejo" fail hoga. Fix: Account ka platform naam backend wali list se bhejo, handle alag rakho. **(Cycle 2 mein fix)**
- [x] 62. [Backend][BUG] Masla: Tool ke outreach status followup2 aur closed backend ki list aur database check mein hain hi nahi, aisi brand ho to sync ruk jayega. Fix: Backend aur database mein dono status shamil karo. **(Cycle 2 mein fix)**
- [x] 63. [Backend][BUG] Masla: Sync mein post ka order, outreach ki status tareekhein, library aur bio links ka sort server par save hi nahi hotay, wapis lao to tartib aur history badal jati hai. Fix: Ye khaanay database aur sync dono mein shamil karo. **(Cycle 2 mein fix)**
- [x] 64. [Backend][BUG] Masla: Tool har 2 minute `/api/health` check karta hai lekin backend ka rasta `/health` hai, is liye zinda backend bhi "jawab nahi de raha" dikhayega. Fix: Dono taraf aik hi rasta rakho. **(Cycle 2 mein fix)**
- [x] 65. [Backend][BUG] Masla: Sync puranay record delete karke naye banata hai, post ki id badal jati hai aur publish queue ki history bhi saath ur jati hai. Fix: Record pehchan ke saath update karo, delete sirf jo asal mein gaya ho. **(Cycle 4 mein fix)**
- [x] 66. [Backend][BUG] Masla: Backend 1 MB se bari request rokta hai lekin tool 5000 posts tak ka data bhej sakta hai, bara data sync kabhi nahi hoga. Fix: Had dono taraf aik rakho aur bari sync ko hisso mein bhejo. **(Cycle 6 mein fix)**
- [x] 67. [Backend][BUG] Masla: Register kartay waqt har user ka naam "Asad Farooq" hardcode bhejta hai, doosra user bhi Asad ban jata hai. Fix: Naam user se lo ya khali rakho. **(Cycle 2 mein fix)**
- [x] 68. [Backend][BUG] Masla: Editor post ko workspace se nikaal kar (workspace_id khali karke) khud ready kar sakta hai, approval wala rok bypass ho jata hai. Fix: Workspace se nikaalna bhi admin/owner ki ijazat se ho. **(Cycle 2 mein fix)**
- [x] 69. [Backend][BUG] Masla: Scheduler aik hi BulkPublish key se har user aur har workspace ki post publish karta hai, connection check hi nahi hota ke ye account connect hai bhi ya nahi. Fix: Har workspace ki apni connection aur key ka hisaab rakho, baghair connection publish na karo. **(Cycle 3 mein fix)**
- [ ] 70. [Backend][BUG] Masla: Publish mein pehla comment, konsa account, schedule time aur dobara try par duplicate rokne wali pehchan nahi jati, aur asal endpoint abhi confirm bhi nahi. Fix: Payload mukammal karo aur asal BulkPublish account par test karke likho.
- [x] 71. [Backend][BUG] Masla: MCP server ke outreach status puranay hain (followup2/closed nahi), accounts purani table se atay hain asal connections se nahi, aur team/connect ke tools hi nahi. Fix: MCP ko tool/backend ke barabar lao. **(Cycle 3 mein fix)**
- [x] 72. [Backend][IMP] Masla: MCP server user na milay to khud owner user bana deta hai aur OMNI_USER_ID jo likho usi ka data de deta hai, koi jaanch nahi. Fix: User khud na banao, ghalat id par saaf error do. **(Cycle 3 mein fix)**
- [x] 73. [Backend][IMP] Masla: API list mein pagination, search aur filter nahi, 5000 tak record aik saath atay hain. Fix: Limit/offset aur aam filter lagao. **(Cycle 4 mein fix)**
- [x] 74. [Backend][IMP] Masla: Password bhool jao to wapis lanay ka rasta nahi, email verify nahi, aur logout ke baad token server par band bhi nahi hota. Fix: Password reset aur token band karne ka tareeqa lagao. **(Cycle 7 mein fix)**
- [x] 75. [Backend][BUG] Masla: Invite token ki koi expiry nahi, saalon purana token bhi chalega, aur accept par khaas rate limit bhi nahi. Fix: Invite par expiry lagao aur accept ki koshishen mehdood karo. **(Cycle 3 mein fix)**
- [x] 76. [Backend][BUG] Masla: Connect mein provider ka naam jo marzi likh do chal jata hai, aur "upload-post" ke liye refresh env ka naam hyphen ki wajah se ban hi nahi sakta. Fix: Provider ki band list rakho aur env naam ka saaf usool banao. **(Cycle 3 mein fix)**
- [x] 77. [Backend][IMP] Masla: Token expire honay ka pata sirf connections list kholne par chalta hai, pehle se khabar ya dashboard par nishan nahi ata. Fix: Expiry se pehle haal badlo aur tool mein wazeh dikhao. **(Cycle 5 mein fix)**
- [x] 78. [Backend][IMP] Masla: Database mein outreach/stats/bio par user index nahi, zyada tar table mein updated_at nahi, aur post order/status tareekh walay khaanay hi nahi. Fix: Index aur khaanay migration se lagao. **(Cycle 4 mein fix)**
- [x] 79. [Backend][IMP] Masla: Health check sirf "ok" kehta hai, database ya scheduler band ho tab bhi, aur server par log/request pehchan ka koi hisaab nahi. Fix: Health mein database check aur saaf log lagao. **(Cycle 3 mein fix)**
- [x] 80. [Backend][IMP] Masla: Rate limit server ki memory mein hai, restart ya doosra server ho to hisaab ur jata hai, aur register par "ye email pehle se hai" se email ka pata chal jata hai. Fix: Limit ka hisaab mehfooz jagah rakho, register ka jawab aam rakho. **(Cycle 5 mein fix)**

## Security (81–92)

- [x] 81. [Security][IMP] Masla: Backend token 7 din ke liye browser localStorage mein rehta hai, koi script chal jaye to token chori ho sakta hai. Fix: Token ki muddat chhoti karo ya httpOnly cookie wala rasta banao. **(Cycle 5 mein fix)**
- [x] 82. [Security][IMP] Masla: CSP mein unsafe-inline hai aur har jagah inline onclick hai, XSS ki asal rok kamzor hai. Fix: Inline handler hata kar script alag karo, CSP sakht karo. **(Cycle 8 mein fix: data-act delegation, script-src/style-src sirf self, tool+website+help+privacy+404 sab par unsafe-inline khatam)**
- [x] 83. [Security][IMP] Masla: Media link preview mein koi bhi https photo khud load ho jati hai, bahar walay server ko user ka IP aur waqt mil jata hai. Fix: Photo load karne se pehle ijazat ya saaf nishan dikhao. **(Cycle 5 mein fix)**
- [x] 84. [Security][IMP] Masla: Backend address jo marzi https likh do, email, password aur token usi server ko chalay jatay hain, warning bohat halki hai. Fix: Pehli dafa saaf warning aur server ka naam confirm karwao. **(Cycle 5 mein fix)**
- [x] 85. [Security][IMP] Masla: Invite token Team page par saaf likha rehta hai, screenshot ya screen share mein leak ho sakta hai. Fix: Token sirf aik dafa dikhao, phir chhupa do, copy button do. **(Cycle 4 mein fix)**
- [x] 86. [Security][IMP] Masla: Asad ka zaati WhatsApp number website aur tool preview mein sab ko dikhta hai. Fix: Number hatao ya sirf business wala rabta rakho jo sab ke liye ho. **(Cycle 4 mein fix)**
- [x] 87. [Security][IMP] Masla: Backend live ho to koi bhi register kar sakta hai, na invite rok hai na captcha, spam account bante rahenge. Fix: Register band karne ya sirf invite se kholne ka option lagao. **(Cycle 4 mein fix)**
- [x] 88. [Security][IMP] Masla: Token encryption key na ho to JWT secret se ban jati hai aur key badalne par puranay token dobara encrypt karne ka rasta nahi. Fix: Asal deploy par alag key lazmi karo aur key badalne ka tareeqa banao. **(Cycle 5 mein fix)**
- [x] 89. [Security][IMP] Masla: Connect ka state kabhi expire nahi hota aur access token browser se hota hua server jata hai. Fix: State par expiry lagao, token wala rasta sirf server se server rakho. **(Cycle 4 mein fix)**
- [x] 90. [Security][IMP] Masla: Backend par apna data export karna ya account/data delete karna nahi ata, audit log bhi hamesha rehta hai. Fix: Data export, account delete aur audit safai ka usool banao. **(Cycle 4 mein fix)**
- [x] 91. [Security][IMP] Masla: GitHub Pages par asal security headers nahi lag sakte, meta CSP us ka badal nahi, frame rok kamzor hai. Fix: Custom domain/host par headers lagao ya had saaf likho. **(Cycle 6 mein fix)**
- [x] 92. [Security][IMP] Masla: mcp.json mein API key wali jagah tracked file mein hai, galti se asal key commit ho sakti hai, aur BulkPublish MCP npx se baghair version bandhay chalta hai. Fix: Key wali file alag local rakho, MCP version bandh kar lagao. **(Cycle 5 mein fix)**

## SEO (93–102)

- [x] 93. [SEO][BUG] Masla: Tool page par noindex hai lekin sitemap mein wahi tool 0.9 priority ke saath shamil hai, search engine ko ulta ishara milta hai. Fix: Ya tool index karo ya sitemap se hatao, aik faisla rakho. **(Cycle 2 mein fix)**
- [x] 94. [SEO][BUG] Masla: llms.txt mein ab bhi sirf 7 platform likhay hain aur llms-full.txt mein purani hero copy hai, AI jawab purani baat uthayenge. Fix: Dono file website ki asal copy se dobara banao. **(Cycle 3 mein fix)**
- [x] 95. [SEO][IMP] Masla: Meta description mein 19 platforms ki poori list thoonsi hai, lambi hai aur parhne walay ke liye faida kam hai. Fix: Chhoti description likho, platform ginati aik jumlay mein rakho. **(Cycle 4 mein fix)**
- [x] 96. [SEO][IMP] Masla: Schema mein dateModified haath se likhi tareekh hai, qeemat PKR mein hai aur app ka URL website se alag hai, waqt ke saath purana ho jayega. Fix: Schema ko asal page aur tareekh se milta rakho. **(Cycle 5 mein fix)**
- [x] 97. [SEO][IMP] Masla: Sitemap mein sirf 3 URL hain aur lastmod haath se badalna parta hai, bhool jao to purani tareekh rehti hai. Fix: Sitemap khud banay ya har release par tareekh check ho. **(Cycle 6 mein fix)**
- [x] 98. [SEO][IMP] Masla: Website aik hi page hai, "social media scheduler" jaisi search ke liye koi guide ya madad wala page nahi. Fix: Asal sawalon par chand madad walay page banao. **(Cycle 6 mein fix)**
- [x] 99. [SEO][IMP] Masla: English website ke section ka id "kaam" hai aur anchor Roman Urdu mein hai, link share karne par ajeeb lagta hai. Fix: Anchor English rakho, purana link bhi chalta rakho. **(Cycle 3 mein fix)**
- [x] 100. [SEO][IMP] Masla: Har page ki OG image aik hi hai, privacy page share ho to bhi wahi aam tasveer ati hai. Fix: Kam az kam baray pages ki apni saaf OG image rakho. **(Cycle 6 mein fix)**
- [x] 101. [SEO][BUG] Masla: Tool ka canonical website ki taraf hai lekin us ka og:url tool ki taraf hai, dono ishare mel nahi khatay. Fix: Canonical aur og:url aik hi faislay par rakho. **(Cycle 2 mein fix)**
- [ ] 102. [SEO][IMP] Masla: Search Console, Bing aur asal search mein naam check karna abhi baqi likha hai, live haal docs mein wazeh nahi. Fix: Live honay ke baad sitemap submit aur pehla check likh kar band karo.

## Mobile (103–112)

- [x] 103. [Mobile][IMP] Masla: Mobile par neeche bottom nav, sticky composer button aur toast teeno aik hi jagah ke qareeb hain, toast button ke upar aa sakta hai. Fix: Toast ko bottom nav se upar rakho, jagah ka hisaab saaf karo. **(Cycle 4 mein fix)**
- [x] 104. [Mobile][IMP] Masla: Calendar mahina view mein mobile par post ki tafseel chhup jati hai, sirf ginati dikhti hai, post dekhne Queue jana parta hai. Fix: Din dabane par us din ki posts wahi dikhao. **(Cycle 4 mein fix)**
- [x] 105. [Mobile][IMP] Masla: Hafta calendar mobile par 7 khaanay side par scroll hotay hain, swipe ka ishara nahi aur din katay hue lagtay hain. Fix: Hafta view ko mobile par din wise list banao. **(Cycle 5 mein fix)**
- [x] 106. [Mobile][IMP] Masla: Queue ke upar search, do select, sort aur status chips mil kar lambi patti ban jatay hain, asal posts neeche dhakel jatay hain. Fix: Filter ko aik "Filter" button ke peeche rakho. **(Cycle 6 mein fix)**
- [x] 107. [Mobile][IMP] Masla: Connect aur Team ki har row mein button neeche ata hai, 19 platform scroll karna lamba hai. Fix: Row chhoti rakho, action dayein taraf ya aik menu mein rakho. **(Cycle 6 mein fix)**
- [x] 108. [Mobile][BUG] Masla: Website mobile nav mein section link chhup jatay hain aur theme button plus "Open the tool" 320px par tang par sakta hai. Fix: Mobile par saaf menu banao, CTA hamesha asaan rakho. **(Cycle 4 mein fix)**
- [x] 109. [Mobile][BUG] Masla: Pricing comparison table mobile par baghair scroll walay dabay ke hai, teen khaanay tang ho kar parhna mushkil karte hain. Fix: Table ko side scroll do ya mobile par row wise list banao. **(Cycle 4 mein fix)**
- [x] 110. [Mobile][IMP] Masla: Bottom nav mein due follow-up ka nishan "Aur" par ata hai, user ko samajh nahi ata due kahan hai. Fix: Outreach ko bottom nav mein jagah do ya due ka nishan wazeh karo. **(Cycle 5 mein fix)**
- [x] 111. [Mobile][IMP] Masla: Preview ke 19 tabs mobile par kai line mein phail jatay hain, caption aur preview bohat neeche chalay jatay hain. Fix: Mobile par platform select rakho, tabs hatao. **(Cycle 4 mein fix)**
- [x] 112. [Mobile][IMP] Masla: Mobile composer mein caption khaana 34vh ka hai aur keyboard khulne par sticky button ke saath likhne ki jagah tang ho jati hai. Fix: Keyboard ke saath composer ki unchai aur button ki jagah jaancho. **(Cycle 6 mein fix)**

## Accessibility (113–122)

- [x] 113. [Accessibility][BUG] Masla: Tool mein 11 h1 hain, har section ka apna, screen reader ke liye page ka asal unwaan saaf nahi, DESIGN-CHECKLIST mein ye theek likha hai. Fix: Aik h1 rakho, section unwaan h2 karo. **(Cycle 3 mein fix)**
- [x] 114. [Accessibility][BUG] Masla: Preview tabs par tab wala role hai lekin panel, aria-controls aur arrow key wala bartao nahi, har tab par Tab dabana parta hai. Fix: Ya asal tab pattern banao ya select istemal karo. **(Cycle 4 mein fix)**
- [x] 115. [Accessibility][BUG] Masla: Chhupa hua platform select keyboard focus le leta hai lekin nazar nahi ata, focus ghayab lagta hai. Fix: Chhupay select ko focus se bahar rakho ya wazeh dikhao. **(Cycle 4 mein fix)**
- [x] 116. [Accessibility][BUG] Masla: Composer mein "Platform" label kisi khaanay se jura nahi, chips ka group label se nahi milta. Fix: Label ko group ke saath sahi tareeqay se joro. **(Cycle 4 mein fix)**
- [x] 117. [Accessibility][IMP] Masla: Calendar din ka aria-label sirf tareekh hai, us din kitni post hain aur status kya hai ye nahi batata. Fix: Din ke label mein post ginati aur haal shamil karo. **(Cycle 4 mein fix)**
- [x] 118. [Accessibility][IMP] Masla: Undo toast 6 second mein ghayab ho jata hai aur focus wahan jata hi nahi, keyboard wala user undo miss kar sakta hai. Fix: Undo ko zyada waqt do aur keyboard se wahan pahunchnay ka rasta rakho. **(Cycle 4 mein fix)**
- [x] 119. [Accessibility][IMP] Masla: Status aur due sirf rang se samajh atay hain aur followers chart ke peeche data table nahi hai. Fix: Rang ke saath lafz/nishan rakho, chart ka data list mein bhi do. **(Cycle 5 mein fix)**
- [x] 120. [Accessibility][BUG] Masla: Chhotay button 32–36px ke hain aur touch par 44px wala usool chips, preview tabs aur menu button par lagta hi nahi. Fix: Har dabne wali cheez touch par kam az kam 44px rakho. **(Cycle 4 mein fix)**
- [x] 121. [Accessibility][IMP] Masla: Command palette mein listbox ke andar button option hain, aria-activedescendant nahi, screen reader ko chuna hua result saaf nahi milta. Fix: Palette ko asal listbox pattern par banao. **(Cycle 5 mein fix)**
- [x] 122. [Accessibility][IMP] Masla: Mobile "Aur" sheet mein unwaan aur band karne ka button nahi, aur aik harf walay shortcuts screen reader ke apnay shortcuts se takra sakte hain. Fix: Sheet mein unwaan/close rakho, shortcuts band karne ka option do. **(Cycle 5 mein fix)**

## Performance (123–128)

- [x] 123. [Performance][IMP] Masla: Tool aik 157 KB ki HTML file hai, chhoti tabdeeli par bhi poori file dobara ati hai aur cache ka faida kam hai. Fix: CSS/JS alag file mein rakho taake cache kaam karay. **(Cycle 8 mein fix: app.css/app.js/theme.js alag, tool HTML 268 KB se 42 KB, service worker shell v8 mein saari files)**
- [x] 124. [Performance][IMP] Masla: Page khultay hi saaray section render hotay hain aur dashboard har minute dobara banta hai, chahe user doosray section mein ho. Fix: Sirf dikhai denay wala section banao, minute wala render band karo jab zaroorat na ho. **(Cycle 6 mein fix)**
- [x] 125. [Performance][IMP] Masla: Search mein har harf par poori list dobara banti hai, 5000 posts hon to tool sust par jayega. Fix: Thora ruk kar search chalao aur lambi list hisso mein dikhao. **(Cycle 5 mein fix)**
- [x] 126. [Performance][IMP] Masla: Service worker ka cache naam haath se badalna parta hai aur nayi version anay par user ko khabar nahi milti, purani file chalti reh sakti hai. Fix: Version khud badlay aur "nayi version hai, refresh karo" dikhao. **(Cycle 5 mein fix)**
- [x] 127. [Performance][IMP] Masla: Media preview asal bari photo load karta hai, size ya chhoti copy ka koi hisaab nahi. Fix: Preview mein mehdood size rakho aur bari photo par warning do. **(Cycle 5 mein fix)**
- [x] 128. [Performance][IMP] Masla: Backend sync har dafa poora data bhejta aur lata hai, sirf aik post badli ho tab bhi. Fix: Sirf badla hua data bhejo ya version check lagao. **(Cycle 6 mein fix)**

## Docs (129–138)

- [x] 129. [Docs][BUG] Masla: QA-REPORT mein ab bhi 32 endpoints aur 9 tests likhay hain jabke asal 45 aur 35 hain, parhne wala ghalat ginati le ga. Fix: Purani report par tareekh aur "purana hai" saaf likho ya ginati theek karo. **(Cycle 3 mein fix)**
- [x] 130. [Docs][BUG] Masla: REQUIREMENTS ke puranay flow mein 7 platform aur 10 account likhay hain, nayi requirement 19 ki hai, dono aik hi file mein takratay hain. Fix: Puranay hisay ko purana nishan lagao, asal usool aik jagah rakho. **(Cycle 5 mein fix)**
- [x] 131. [Docs][BUG] Masla: PRODUCT roadmap mein bulk aur evergreen "baad mein" likhay hain jabke dono ban chukay hain. Fix: Roadmap ko asal haal se milao. **(Cycle 5 mein fix)**
- [x] 132. [Docs][IMP] Masla: COMPLETE-REPORT, FINAL-REPORT, QA-REPORT aur SKILLS-APPLIED aik hi baat dohraye jatay hain, sach wala asal record konsa hai saaf nahi. Fix: Aik asal report rakho, baqi ko tareekh ke saath purana nishan lagao. **(Cycle 5 mein fix)**
- [x] 133. [Docs][IMP] Masla: CONNECT-TEAM aur MCP-CONNECT dono mein 19 platforms ki aik jaisi table hai, aik badlo to doosri purani reh jayegi. Fix: Table aik file mein rakho, doosri wahan ishara karay. **(Cycle 5 mein fix)**
- [x] 134. [Docs][BUG] Masla: DESIGN-CHECKLIST kehta hai h1 theek ho gaye aur 320px check baqi hai, lekin tool mein ab bhi 11 h1 hain aur asal browser check abhi tak nahi hua. Fix: Checklist ko code se jaanch kar sach likho, browser check karo. **(Cycle 5 mein fix)**
- [x] 135. [Docs][IMP] Masla: SEO-CHECK mein live honay ke baad walay kaam likhay hain lekin site live hai ya nahi, docs mein aik saaf haal nahi milta. Fix: Live haal aur tareekh aik jagah likho. **(Cycle 5 mein fix)**
- [x] 136. [Docs][IMP] Masla: ONBOARDING pehle account connect karne ko kehta hai lekin backend optional wala hisaab baad mein ata hai, naya user samajhta hai connect lazmi hai. Fix: Shuruaat mein saaf likho ke baghair connect bhi tool chalta hai. **(Cycle 5 mein fix)**
- [x] 137. [Docs][IMP] Masla: CHANGELOG ki saari entry aik hi tareekh ki hain aur backend/dynamic/connect wali entry akhir mein ultay tartib mein hain. Fix: Tartib aur waqt saaf karo taake pata chale kya kab bana. **(Cycle 5 mein fix)**
- [x] 138. [Docs][IMP] Masla: Frontend ke test, asal browser check aur tool-backend ke darmiyan sync ka contract test nahi hai, isiliye sync wali ghaltiyan pakri nahi gayin. Fix: Sync ka contract test aur browser wala smoke test lagao. **(Cycle 5 mein fix)**

## Product features (139–150)

- [x] 139. [Product][IMP] Masla: Photo/video upload, media library aur har platform ke size ke hisaab se crop nahi hai, sirf link lagta hai. Fix: Media library aur platform size wali rehnumai lagao. **(Cycle 6 mein fix)**
- [x] 140. [Product][IMP] Masla: Comments aur DM aik jagah dekhna/jawab dena nahi hai, roz ka kaam phir har app mein hota hai. Fix: Unified inbox ka pehla chhota version banao. **(Cycle 7 mein fix)**
- [x] 141. [Product][IMP] Masla: Analytics haath se likhna parta hai, har post ka result (reach, save, click) kahin nahi ata. Fix: MCP/API se number khud lao, post wise result dikhao. **(Cycle 7 mein fix)**
- [x] 142. [Product][IMP] Masla: Review wali post client ko dikhane ka share link aur us ka comment/approve nahi ata. Fix: Sirf dekhne wala link aur approve/comment lagao. **(Cycle 7 mein fix)**
- [x] 143. [Product][IMP] Masla: Follow-up due, publish fail ya token expire honay par koi khabar nahi milti, tool kholna yaad rakhna parta hai. Fix: Browser notification ya roz ki saaf khabar lagao. **(Cycle 6 mein fix)**
- [x] 144. [Product][IMP] Masla: Posts aur outreach ka CSV import/export nahi hai, spreadsheet se ana jana mushkil hai. Fix: CSV import/export lagao, ghalat line ki report ke saath. **(Cycle 6 mein fix)**
- [x] 145. [Product][IMP] Masla: Hashtag ginati, link mein UTM aur caption mein link check nahi hai. Fix: Composer mein hashtag ginati aur UTM banane wala chhota hisa lagao. **(Cycle 5 mein fix)**
- [x] 146. [Product][IMP] Masla: Caption/hook likhne mein madad tool ke andar nahi, sirf prompt copy karke bahar jana parta hai, "creative studio" aadha likha hai. Fix: Aik click wali madad lagao ya dawa hatao. **(Cycle 6 mein fix)**
- [x] 147. [Product][IMP] Masla: Har brand/client ka alag workspace aur calendar tool mein nahi banta, sab post aik hi queue mein hain. Fix: Brand wise workspace aur filter lagao. **(Cycle 7 mein fix)**
- [x] 148. [Product][IMP] Masla: Konsa account theek chal raha hai, token kab expire hoga, aakhri publish kab hua, ye sehat wala page nahi hai. Fix: Accounts ki sehat aik jagah dikhao. **(Cycle 6 mein fix)**
- [x] 149. [Product][IMP] Masla: Post ki purani shaklein aur kis ne kab badla, ye history nahi milti. Fix: Post par chhoti history rakho. **(Cycle 6 mein fix)**
- [x] 150. [Product][IMP] Masla: Aik caption saaray platforms par bhejna aur har platform ke liye alag shakl (chhota X version, LinkedIn wala lehja) aik saath banana nahi ata. Fix: Cross-post mein har platform ka alag version edit karne do. **(Cycle 6 mein fix)**

## Cycle 2 (Agent 2, 2026-12-12)

Poora platform dobara dekha: tool, website, backend API/scheduler/MCP, database migrations, PWA aur docs. Pehli list walay maslay dobara nahi likhay. Sach wala hisaab: **12 naye issue milay (151–162)** — 7 BUG, 5 IMP. Kul list ab **162** hai (61 BUG, 101 IMP).
Is cycle mein **16 fix hue**: purani list se 13 (11, 24, 25, 41, 46, 61, 62, 63, 64, 67, 68, 93, 101) aur naye walon se 3 (151, 152, 154), har fix par upar/neeche tick aur Cycle 2 ka nishan hai.
Aadha kaam (tick nahi lagaya, sach yehi hai): 69 par `BULKPUBLISH_OWNER_USER_ID` guard lag gaya hai lekin asal deploy par ye set karna aur har workspace ki apni connection jaanch baqi hai; 71 par MCP outreach status aur status tareekhein barabar ho gayin lekin accounts ab bhi purani table se atay hain aur team/connect tools nahi hain; 79 par health ab database bhi check karta hai lekin scheduler/log wala hisa baqi hai.

- [x] 151. [Backend][BUG] Masla: Backend tak network fail ho jaye to sync wala nishan "baat ho rahi hai" par atka rehta tha, ghalti wala haal lagta hi nahi tha. Fix: Fail hotay hi error haal lagao. **(Cycle 2 mein fix)**
- [x] 152. [Flows][BUG] Masla: Backend logout ya doosray user se login karne par puranay user ka workspace, role aur connections yaad mein reh jatay thay, Connect/Team purana haal dikha saktay thay. Fix: Logout aur naye login par ye haal saaf karo. **(Cycle 2 mein fix)**
- [x] 153. [Flows][IMP] Masla: Follow-up 2 ki due tareekh asal DM se ginni jati hai, follow-up 1 dair se bhejo to doosra follow-up foran due ho jata hai. Fix: Due ka hisaab aakhri status ki tareekh se rakho, ya saaf likho ke ginati DM walay din se hai. **(Cycle 3 mein fix)**
- [x] 154. [Backend][BUG] Masla: Scheduler recycle copy banatay waqt workspace, author aur queue order kho deta tha, team wali post ki copy personal draft ban jati thi. Fix: Copy mein workspace/author rakho aur order aakhir mein lagao. **(Cycle 2 mein fix)**
- [x] 155. [Backend][BUG] Masla: Server se data lanay par confirm mein ginati nahi ati, server par koi hisa khali ho to local notes/connected nishaan chup chaap ur saktay hain. Fix: Lanay se pehle har hisay ki ginati dikhao, khali hisay par khaas warning do. **(Cycle 3 mein fix)**
- [x] 156. [UX][IMP] Masla: Sync kamyab honay par ye saaf nahi hota ke kya server gaya aur kya nahi gaya, maslan server library tool se sync nahi hoti aur theme bhi nahi jati. Fix: Sync ke baad gaya/reh gaya hisa saaf gin kar batao. **(Cycle 3 mein fix)**
- [x] 157. [Backend][BUG] Masla: Analytics mein aik platform aur aik tareekh ke kai record ban saktay hain, backend mein rok nahi, chart aur growth ka hisaab ulajh sakta hai. Fix: Platform+tareekh par aik hi record rakho, dobara aye to update karo. **(Cycle 3 mein fix)**
- [x] 158. [Backend][IMP] Masla: Aik hi brand outreach mein backend aur MCP se kai dafa add ho sakta hai, tool confirm mangta hai lekin API nahi rokta. Fix: Brand par duplicate ki jaanch API/MCP mein bhi rakho. **(Cycle 3 mein fix)**
- [x] 159. [UX][IMP] Masla: Har 2 minute wala health check sync wali line par apna waqt likh deta hai, aakhri asal sync kab hua ye chhup jata hai. Fix: Health ka haal alag rakho, aakhri sync ka waqt mehfooz rakho. **(Cycle 3 mein fix)**
- [x] 160. [Backend][BUG] Masla: Backend token expire ho jaye to purana token save rehta hai, har load fail hota hai aur dobara login ka saaf rasta nahi milta. Fix: 401 par token saaf karke Library login ki taraf saaf ishara do. **(Cycle 3 mein fix)**
- [x] 161. [Flows][BUG] Masla: Chaltay hue connection ko dobara connect shuru karte hi backend usay pending kar deta hai, beech mein cancel kar do to purana connected haal wapis nahi ata. Fix: Naya connect mukammal honay tak purana haal mehfooz rakho. **(Cycle 3 mein fix)**
- [x] 162. [UX][IMP] Masla: Bulk post mein sirf "LinkedIn" ya "Facebook" likho to tool chup chaap Profile/Page chun leta hai, user ka matlab doosra ho sakta hai. Fix: Aisi line par chuna hua account saaf batao ya Profile/Page lazmi likhwao. **(Cycle 3 mein fix)**


## Cycle 3 (Agent 3, 2026-12-12)

Poora platform dobara dekha: tool, website, backend API/scheduler/MCP, database migrations, PWA aur docs. **12 naye issue milay (163–174)** — 5 BUG, 7 IMP. Kul list ab **174** hai (66 BUG, 108 IMP).
Is cycle mein **40 fix hue**: purani list se 34 (16, 18, 20, 21, 26, 27, 28, 29, 32, 36, 49, 50, 51, 52, 53, 69, 71, 72, 75, 76, 79, 94, 99, 113, 129, 153, 155, 156, 157, 158, 159, 160, 161, 162) aur naye walon se 6 (163, 166, 171, 172, 173, 174). Har fix par tick aur Cycle 3 ka nishan hai. Backend tests **53/53 pass** (pehle 46 thay, Cycle 3 ke 7 naye tests `backend/test/cycle3.test.js` mein hain).
Baray fix sach mein: composer mein account chunna (chaaron Instagram alag, preview usi account ka, post par account save), workspace chunna aur approval flow tool se (editor review, admin/owner ready, server par save, team posts queue mein merge), connect har account ki alag row aur disconnect sirf wahi account, OAuth verify ke baghair Connected nahi lagta (provider verify endpoint ya direct token lazmi, warna pending + 409), scheduler fail-closed (owner set na ho ya chuna account connected na ho to publish nahi, copy-paste wajah ke saath), MCP mein workspaces/connections/team tools aur approval rule, health mein database + scheduler haal aur request log/id.
Aadha kaam (tick nahi lagaya, sach yehi hai): 6 par theme-color theme ke saath badalta hai lekin manifest/favicon ab bhi dark hain; 48 par connect/disconnect/post button kaam ke dauraan band hotay hain lekin invite/backend walay baqi hain; 70 par publish payload mukammal hai (account, pehla comment, schedule, idempotency key) lekin asal BulkPublish account par test Asad ke account connect honay ke baad hoga; 78 par indexes aur account/expiry khaanay lag gaye lekin har table mein updated_at ab bhi nahi; 89 par connect state 30 minute mein expire hota hai lekin direct token ab bhi browser se hota hua server jata hai. Asad ke liye baqi asal qadam: backend `.env` mein `BULKPUBLISH_OWNER_USER_ID` aur `BULKPUBLISH_VERIFY_URL` set karna jab BulkPublish account connect ho, warna scheduler aur connect sach mein pending/copy-paste rahenge, jhoota connected/published nahi lagega.

- [x] 163. [Flows][BUG] Masla: Team post ki local copy sync mein personal post ban kar dobara server ja sakti thi, aur server se data lanay par team posts ur sakti theen. Fix: Sync se team posts bahar rakho, pull par team posts mehfooz rakho. **(Cycle 3 mein fix)**
- [x] 164. [UX][IMP] Masla: Local mode ka Connected nishaan onboarding ko asal connection jaisa lagta hai, qadam done ho jata hai halanke check hua hi nahi. Fix: Onboarding mein nishaan aur asal confirm alag likho. **(Cycle 4 mein fix)**
- [x] 165. [Backend][IMP] Masla: Scheduler guard token expiry ko string compare se jaanchta hai, timezone wala farq ho to ghalat faisla ho sakta hai. Fix: Expiry ko asal waqt mein badal kar compare karo. **(Cycle 4 mein fix)**
- [x] 166. [Backend][BUG] Masla: Publish queue sirf post bananay walay ko dikhti thi, workspace ke admin ko editor ki post ka publish haal nazar nahi ata tha. Fix: Queue workspace members ko bhi dikhao. **(Cycle 3 mein fix)**
- [x] 167. [Security][IMP] Masla: Health jawab mein scheduler ki aakhri ghalti sab ko dikhti hai, andar ki tafseel bahar ja sakti hai. Fix: Public health mein sirf haal rakho, ghalti ki tafseel log mein rakho. **(Cycle 4 mein fix)**
- [x] 168. [Backend][IMP] Masla: Analytics duplicate rok wali migration puranay duplicate record chup chaap delete kar deti hai, sirf aakhri rehta hai aur report nahi milti. Fix: Migration se pehle duplicate ki ginati log karo. **(Cycle 5 mein fix)**
- [x] 169. [Flows][IMP] Masla: Purana Connected nishaan (sirf platform naam) naye hisaab mein sirf default account par lagta hai, baqi Instagram accounts disconnected lagtay hain halanke user ne platform connect kiya tha. Fix: Pehli dafa user se poochho konsa account tha, ya saaf batao ke nishaan default par laga hai. **(Cycle 5 mein fix)**
- [x] 170. [UX][IMP] Masla: Publish ka haal wala hissa sirf Queue khulne par load hota hai, status badalne ke baad purana haal dikh sakta hai. Fix: Status badalne aur waqt guzarne par panel dobara load karo. **(Cycle 4 mein fix)**
- [x] 171. [UX][BUG] Masla: Composer mein chuna hua workspace reload par bhool jata tha, team post galti se personal ban sakti thi. Fix: Chuna workspace yaad rakho. **(Cycle 3 mein fix)**
- [x] 172. [UX][IMP] Masla: Platform badalne par account hamesha default par wapis chala jata tha, har platform ka chuna account yaad nahi rehta tha. Fix: Har platform ka account alag yaad rakho. **(Cycle 3 mein fix)**
- [x] 173. [Backend][BUG] Masla: MCP ki posts list mein workspace ki posts editor/admin ko nahi milti theen, sirf apni personal posts atin theen. Fix: Jin workspaces mein member ho, un ki posts bhi list mein do. **(Cycle 3 mein fix)**
- [x] 174. [Flows][BUG] Masla: Jin accounts ka handle abhi lagana hai, un ka placeholder ("Account lagana hai") composer aur connect mein asal handle jaisa ja sakta tha. Fix: Placeholder handle kabhi asal account na bane, prompt khali khulay. **(Cycle 3 mein fix)**


## Cycle 4 (Agent 4, 2026-12-12)

Poora platform dobara dekha: tool, website, backend API/scheduler/MCP, database migrations, PWA/service worker aur docs. **12 naye issue milay (175–186)** — 8 BUG, 4 IMP. Kul list ab **186** hai (74 BUG, 112 IMP).
Is cycle mein **45 fix hue**: purani list se 33 (6, 22, 31, 34, 43, 45, 48, 54, 60, 65, 73, 78, 85, 86, 87, 89, 90, 95, 103, 104, 108, 109, 111, 114, 115, 116, 117, 118, 120, 164, 165, 167, 170) aur naye walon se 12 (175–186 saaray). Har fix par tick aur Cycle 4 ka nishan hai. Backend tests **64/64 pass** (pehle 53 thay, Cycle 4 ke 11 naye tests `backend/test/cycle4.test.js` mein hain; tool/website ke inline script aur backend ki saari JS files par `node --check` bhi pass).
Aadha baqi wala hisaab sach mein: 6 mukammal (theme-color ke saath favicon aur light manifest bhi theme se badaltay hain, `manifest-light.webmanifest` service worker cache mein bhi hai); 48 mukammal (invite, accept, workspace, backend login/push/pull, live analytics, role badalna aur member hatana, sab kaam ke dauraan band hotay hain); 78 mukammal (har table mein `updated_at`, trigger se khud badalta hai, audit log jaan boojh kar bahar hai kyun ke wo record hai); 89 mukammal (state 30 minute expiry pehle se tha, ab direct token browser se default band hai, sirf server par `ALLOW_DIRECT_TOKEN=1` jaan boojh kar lagao to khulta hai, aam rasta provider verify server-se-server hai). **70 ab bhi aadha hai aur tick nahi lagaya**: publish payload mukammal hai lekin asal BulkPublish test Asad ke account connect honay ke baad hi hoga.
Baray fix sach mein: sync ab record pehchan kar update karta hai (post id aur publish queue history mehfooz, 65), bohat purani ready post key lagtay hi khud publish nahi hoti (54), API list par pagination/filter/search (73), register band karne ka option aur data export/account delete (87/90), preview ke 19 tabs ki jagah select (111/114), calendar chip asal button hai aur purani date par warning (45/60), zaati number website/tool preview se hata diya (86), invite token copy button ke saath 2 minute mein chhup jata hai (85).

- [x] 175. [Backend][BUG] Masla: Live analytics refresh mein source jo field na bheje, purana number 0 ho jata tha. Fix: Missing field par purana number mehfooz rakho. **(Cycle 4 mein fix)**
- [x] 176. [Backend][BUG] Masla: Member ko owner banane par workspace ka owner_id purana rehta tha, scheduler guard puranay owner ko dekhta tha. Fix: Owner bante hi owner_id bhi badlo. **(Cycle 4 mein fix)**
- [x] 177. [Backend][BUG] Masla: MCP ki publish_queue sirf apni posts dikhati thi, workspace admin ko editor ki post ka haal nahi milta tha (API par ye Cycle 3 mein theek hua tha, MCP reh gaya tha). Fix: MCP mein bhi workspace members ko queue dikhao. **(Cycle 4 mein fix)**
- [x] 178. [Backend][BUG] Masla: MCP analytics_summary khali platform walay record bhi la sakta tha, summary mein be-naam platform ata tha. Fix: Khali platform walay record summary se bahar rakho. **(Cycle 4 mein fix)**
- [x] 179. [Flows][IMP] Masla: Publish 3 dafa fail ho jaye to post hamesha ke liye ruk jati thi, dobara line mein lagane ka koi rasta nahi tha. Fix: Queue panel mein "Dobara line mein lagao" button aur API, admin/owner ke liye. **(Cycle 4 mein fix)**
- [x] 180. [Backend][BUG] Masla: Workspace banate waqt workspace, owner member aur audit alag alag likhay jatay thay, beech mein fail ho to adhoora workspace reh sakta tha. Fix: Teeno aik transaction mein likho. **(Cycle 4 mein fix)**
- [x] 181. [Security][BUG] Masla: Connect complete do dafa aik saath aye to dono aik hi state se chal saktay thay, doosra pehlay ko overwrite kar sakta tha. Fix: State atomic tareeqay se claim karo, sirf pehla jeetay. **(Cycle 4 mein fix)**
- [x] 182. [UX][IMP] Masla: Backup import mein kharab/duplicate record chup chaap skip ho jatay thay, ginati nahi milti thi. Fix: Confirm mein skip honay walay record ki ginati batao. **(Cycle 4 mein fix)**
- [x] 183. [Backend][IMP] Masla: Publish queue API hamesha aakhri 200 row deta tha, purani fail row tak pahunchnay ka rasta nahi tha. Fix: Queue par limit/offset aur total lagao. **(Cycle 4 mein fix)**
- [x] 184. [Flows][BUG] Masla: Backup file ki version check nahi hoti thi, nayi version ki file puranay tool mein aadhi import ho sakti thi. Fix: Version 1 se aagay wali file saaf rok do. **(Cycle 4 mein fix)**
- [x] 185. [Performance][IMP] Masla: Analytics summary har platform ki poori series bhejta tha, saalon ka data ho to jawab phool jata tha. Fix: Series aakhri 365 record tak rakho. **(Cycle 4 mein fix)**
- [x] 186. [Performance][BUG] Masla: Light theme ka manifest service worker cache mein nahi tha, offline light theme par manifest nahi milta. Fix: Manifest-light ko shell cache mein dalo aur cache version badlo. **(Cycle 4 mein fix)**

## Cycle 5 (Agent 5, 2026-12-12)

Poora platform dobara dekha: tool, website, backend API/scheduler/MCP, database migrations, PWA/service worker aur saari docs. **12 naye issue milay (187–198)** — 8 BUG, 4 IMP. Kul list ab **198** hai (82 BUG, 116 IMP).
Is cycle mein **48 fix hue**: purani list se 36 (2, 3, 7, 8, 9, 12, 19, 59, 77, 80, 81, 83, 84, 88, 92, 96, 105, 110, 119, 121, 122, 125, 126, 127, 130, 131, 132, 133, 134, 135, 136, 137, 138, 145, 168, 169) aur naye walon se 12 (187–198 saaray). Har fix par tick aur Cycle 5 ka nishan hai. Backend tests **75/75 pass** (pehle 64 thay, Cycle 5 ke 11 naye tests `backend/test/cycle5.test.js` mein hain, sync contract aur tool id smoke test samait; tool/website ke inline script, backend ki saari JS files aur sw.js par `node --check` bhi pass).
Sach wala note: 7 code mein pehle se theek tha (best times 7 dikhte hain, baqi button ke peeche), is cycle mein jaanch kar tick kiya. 92 mein BulkPublish MCP tracked `mcp.json` se nikal kar `mcp.local.json.example` mein gaya, exact version wahan pin karna Asad ke install par hai, placeholder saaf likha hai. Aadha kaam sirf 70 par hai (asal BulkPublish test Asad ke account ke baad), wo khula hai.
Baray fix sach mein: rate limit ab database mein hai aur register ka jawab email nahi batata (80), token 7 din se 1 din (81), production mein encryption key lazmi aur key rotate ka CLI (88), token expiry se pehle nishaan dashboard/connect par (77/12), photo preview click par load hota hai, bahar ke server ko khud khabar nahi jati (83/127), backend server badlay to email/password janay se pehle saaf confirm (84), backup yaad-dihani (59), Queue platform filter saaray 19 platforms par aur naam asal walay (198).

- [x] 187. [Flows][BUG] Masla: Dashboard chart ka latest number array ki tartib par tha, purana record baad mein aye to wahi latest lag jata tha. Fix: Har platform ka sab se nayi tareekh wala record lo. **(Cycle 5 mein fix)**
- [x] 188. [Backend][BUG] Masla: Token expiry ISO shakal (Z ke saath) mein aye to connect-team usay ghalat parh kar foran expire mana deta tha, scheduler wala hisaab theek tha lekin ye wala nahi. Fix: Dono shaklein asal waqt mein badal kar compare karo, ghalat tareekh par expire na mano. **(Cycle 5 mein fix)**
- [x] 189. [Backend][BUG] Masla: Token refresh wali fetch par timeout nahi tha, provider latak jaye to scheduler ka round hamesha atka rehta tha. Fix: Refresh par 15 second timeout lagao. **(Cycle 5 mein fix)**
- [x] 190. [Docs][IMP] Masla: Zinda docs mein 48 endpoints aur 53 tests likhay thay, asal ginati aagay nikal chuki thi. Fix: BACKEND, README, PRODUCT aur REQUIREMENTS mein asal ginati (51 endpoints, 75 tests) likho. **(Cycle 5 mein fix)**
- [x] 191. [Backend][IMP] Masla: Posts due wali list par koi limit nahi thi, jawab be-had bara ho sakta tha. Fix: Due par limit/offset aur total lagao. **(Cycle 5 mein fix)**
- [x] 192. [Backend][BUG] Masla: MCP se outreach add karne par tareekh UTC ki lagti thi, Karachi ke hisaab se din peeche ho sakta tha. Fix: MCP bhi Karachi tareekh istemal kare. **(Cycle 5 mein fix)**
- [x] 193. [Performance][IMP] Masla: Backend health check har 2 minute baghair timeout ke chalta tha, latka hua server check par check jama kar sakta tha. Fix: 10 second timeout aur aik waqt mein aik hi check. **(Cycle 5 mein fix)**
- [x] 194. [Flows][BUG] Masla: Backup export 2 MB se bara ban sakta tha lekin import 2 MB par rok deta tha, apna hi backup wapis nahi ata tha. Fix: Import ki had 10 MB karo. **(Cycle 5 mein fix)**
- [x] 195. [Backend][BUG] Masla: Invite walay banday ko join se pehle owner banaya ja sakta tha, workspace ka owner_id puranay owner par atka rehta tha. Fix: Owner sirf active member bane. **(Cycle 5 mein fix)**
- [x] 196. [Backend][BUG] Masla: Connect complete mein expires_in aur token_expires_at baghair jaanch save ho jatay thay, ghalat expiry connection ko foran expire dikha deti thi. Fix: Dono ki jaanch karo, ghalat ho to saaf error. **(Cycle 5 mein fix)**
- [x] 197. [Security][IMP] Masla: MCP server ka stdin buffer be-had barh sakta tha agar newline kabhi na aye. Fix: 1 MB se bara message rok kar saaf error do. **(Cycle 5 mein fix)**
- [x] 198. [UX][BUG] Masla: Queue ka platform filter puranay 7 naam par atka tha aur LinkedIn/Facebook naam asal platform naam se mel nahi khatay thay, filter khali result deta tha. Fix: Filter saaray 19 asal platform naam se bharo. **(Cycle 5 mein fix)**

## Cycle 6 (Agent 6, 2026-12-12)

Poora platform dobara dekha: tool, website, backend API/scheduler/MCP, database migrations, PWA/service worker aur saari docs. **16 naye issue milay (199–214)** — 13 BUG, 3 IMP. Kul list ab **214** hai (95 BUG, 119 IMP).
Is cycle mein **53 fix hue**: purani list se 37 (1, 5, 10, 13, 14, 15, 17, 23, 30, 33, 35, 37, 38, 39, 44, 47, 55, 56, 57, 58, 66, 91, 97, 98, 100, 106, 107, 112, 124, 128, 139, 143, 144, 146, 148, 149, 150) aur naye walon se 16 (199–214 saaray). Har fix par tick aur Cycle 6 ka nishan hai. Backend tests **85/85 pass** (pehle 75 thay, Cycle 6 ke 10 naye tests `backend/test/cycle6.test.js` mein hain; tool/website ke inline script, backend ki saari JS files aur sw.js par `node --check` bhi pass).
Sach wala note: 14 code mein pehle se theek tha (preview select Cycle 4 se hai), is cycle mein jaanch kar tick kiya. Aadha kaam tick nahi lagaya: 4 par dohraye janay walay inline style class ban gaye (82 se 58 reh gaye, baqi zyada tar dynamic/unique hain); 40 par website ki ginati wali copy kam ho gayi lekin platform list jahan kaam ki hai wahan rehti hai; 74 par logout/password-change server par token band karte hain aur password reset CLI hai, lekin email verify ab bhi nahi hai; 147 par queue mein workspace filter lag gaya lekin calendar brand wise alag nahi hua. **70 ab bhi aadha hai**: asal BulkPublish test Asad ke account connect honay ke baad hoga. Asal browser mein mobile/visual check is cycle mein bhi nahi hua, CSS/JS jaanch code aur tests se hui hai.
Baray fix sach mein: Agent teams tool se hata diya (plan sirf docs/website mein), section naam Roman Urdu, composer settings templates/bulk se pehle, apnay hashtag/prompt set aur media links, CSV ana jana ghalat line ki ginati ke saath, post history aur X/LinkedIn variants sync samait, outreach mein website masla/note/jawab/agla qadam, analytics tareekh+account+edit, backup mein settings/apnay set aur import par farq, sync hisso mein aur sirf badla hua hisa, scheduler ki copy-paste queue spam rok (209), token logout par server se band (199).

- [x] 199. [Security][BUG] Masla: Delete hua user ya logout ke baad purana token API par chalta rehta tha, requireAuth user ka wajood hi nahi jaanchta tha. Fix: Token_version lazmi milay, logout/password-change par version badh jata hai. **(Cycle 6 mein fix)**
- [x] 200. [Security][BUG] Masla: Analytics CSV mein `=`/`+`/`-`/`@` se shuru honay wali value spreadsheet formula ban sakti thi. Fix: Aisi value ke aagay nishaan laga kar text banao, tool ke CSV export mein bhi yahi hai. **(Cycle 6 mein fix)**
- [x] 201. [Backend][BUG] Masla: Analytics ke din UTC se gine jatay thay (Karachi se aik din ka farq) aur `from=2026-99-99` jaisi ghalat tareekh chal jati thi. Fix: Din Karachi se gino, tareekh asal ho tabhi lo. **(Cycle 6 mein fix)**
- [x] 202. [Security][BUG] Masla: Connect verify par BulkPublish ki API key har provider ko chali jati thi, upload-post/manual ko bhi. Fix: Har provider ko sirf usi ki `*_API_KEY` jaye. **(Cycle 6 mein fix)**
- [x] 203. [Backend][BUG] Masla: Token refresh wali list expiry ko string compare se jaanchti thi, ISO `T...Z` shakal wali expiry choot jati thi. Fix: Expiry asal waqt mein badal kar compare karo. **(Cycle 6 mein fix)**
- [x] 204. [Backend][BUG] Masla: Refresh jawab mein ghalat `expires_in` aye to connection be-wajah reconnect par chala jata tha, aur connect mein negative `expires_in` chal jata tha. Fix: Ghalat par purani expiry rakho, negative saaf reject karo. **(Cycle 6 mein fix)**
- [x] 205. [Backend][BUG] Masla: Owner ko neeche karne par workspace ka owner_id usi puranay owner par atka rehta tha, scheduler guard ghalat banday ko dekhta tha. Fix: Owner_id baqi owner par le jao. **(Cycle 6 mein fix)**
- [x] 206. [Backend][BUG] Masla: Workspace wala rasta body/query ke workspace_id ko rastay walay id par tarjeeh deta tha, aur audit log ki purani entry tak pahunchnay ka rasta nahi tha. Fix: Rastay wala id pehle, audit par limit/offset/total. **(Cycle 6 mein fix)**
- [x] 207. [Backend][BUG] Masla: Sync mein ghalat key (typo) chup chaap ignore ho jati thi aur library item har sync par delete+dobara banta tha, id badal jati thi. Fix: Anjaan key par saaf error, library ki pehchan kind+naam se. **(Cycle 6 mein fix)**
- [x] 208. [Backend][BUG] Masla: MCP se outreach add karne par date khali reh jati thi, liston par limit nahi thi, aur status ready se hatne par approved_by purana rehta tha. Fix: Date Karachi wali lagao, outreach limit, approved_by saaf karo. **(Cycle 6 mein fix)**
- [x] 209. [Backend][BUG] Masla: Key lagi ho aur guard post ko copy-paste mein daal de to scheduler har minute usi post ki nayi queue row banata rehta tha. Fix: Copy-paste tab tak roke jab tak post badal na jaye; sirf key/owner wali wajah key lagne par dobara chalti hai. **(Cycle 6 mein fix)**
- [x] 210. [Performance][IMP] Masla: Service worker har same-origin GET cache mein daal deta tha, cache be-had barh sakta tha. Fix: Sirf shell files cache hon, query wali request cache na ho, cache version v6. **(Cycle 6 mein fix)**
- [x] 211. [Backend][BUG] Masla: Register mein user aur personal workspace alag alag likhay jatay thay, beech mein fail ho to adhoora account reh sakta tha. Fix: Dono aik savepoint/transaction mein likho. **(Cycle 6 mein fix)**
- [x] 212. [Flows][BUG] Masla: Local analytics mein aik platform+tareekh ke kai record ban saktay thay, chart aur growth ulajh jata tha. Fix: Platform+tareekh+account par aik record, aakhri jeet-ta hai. **(Cycle 6 mein fix)**
- [x] 213. [Flows][BUG] Masla: Import/pull save beech mein fail ho to aadha data naya aur aadha purana reh sakta tha. Fix: Pehle temp keys mein likho, phir asal keys par, fail par purana mehfooz. **(Cycle 6 mein fix)**
- [x] 214. [Security][IMP] Masla: Media preview http wali photo bhi load karne deta tha, https page par mixed content aur bahar ke server ko khabar jati thi. Fix: Photo preview sirf https link par load ho. **(Cycle 6 mein fix)**

## Cycle 7 (Agent 7, 2026-12-12)

Poora platform dobara dekha: tool, website, backend API/scheduler/MCP, database migrations, PWA/service worker aur saari docs. **14 naye issue milay (215–228)** — 11 BUG, 3 IMP. Kul list ab **228** hai (106 BUG, 122 IMP).
Is cycle mein **22 fix hue**: purani khuli list se 8 (4, 40, 42, 74, 140, 141, 142, 147) aur naye walon se 14 (215–228 saaray). Har fix par tick aur Cycle 7 ka nishan hai. Backend tests **95/95 pass** (pehle 85 thay, Cycle 7 ke 10 naye tests `backend/test/cycle7.test.js` mein hain; tool/website ke inline script, backend ki saari JS files aur sw.js par `node --check` bhi pass).
Sach wala note: 4 par inline style 58 se 8 reh gaye, baqi 8 dynamic hain (bar ki width/height, platform ka rang) jo class se nahi ho sakte. 74 par password reset aur email verify ka poora flow hai lekin token email se bhejne ke liye server par `AUTH_WEBHOOK_URL` (apna email service/webhook) lagana Asad ka qadam hai, warna reset CLI se hoga. 140 par inbox tool/API/sync/MCP mein hai lekin asal apps se comment/DM khud lanay ke liye account connect hona chahiye, tab tak haath se likha jata hai, copy mein ye sach likha hai. 141 par post-wise result (reach/saves/clicks) tool/API/MCP mein hai aur live analytics hook pehle se hai, asal number connect honay par ayega. 142 share link backend ke saath chalta hai (local mode mein link nahi banta, tool saaf kehta hai pehle sync karo). **70 ab bhi khula hai**: asal BulkPublish test Asad ke account connect honay ke baad hoga. Baqi khulay sirf 82 (CSP/inline onclick), 102 (live SEO check, Pages on honay ke baad) aur 123 (aik bari HTML file) hain.
Baray fix sach mein: browser confirm/prompt bilkul khatam, apna theme wala dialog (password khaana chhupa), analytics har account ka alag hisaab tool/backend/MCP teeno par, editor approved post chup chaap nahi badal sakta, owner account delete kare to team ka workspace transfer ho jata hai cascade se nahi urta, scheduler ka claim atomic hai aur recycle copy mein variants mehfooz rehte hain, sync hash server+email se bandha aur SHA-256 hai.

- [x] 215. [Backend][BUG] Masla: Analytics duplicate rok platform+tareekh par thi, account nahi dekhti thi, 4 Instagram accounts ka aik din ka record aik doosray ko kha jata tha aur summary/card sab account ghula deta tha. Fix: Unique index, API, sync, refresh, summary, MCP aur tool card sab platform+account par karo. **(Cycle 7 mein fix)**
- [x] 216. [Backend][BUG] Masla: Editor ready (approved) post ka text badal deta tha aur post ready hi rehti thi, approved_by bhi purana rehta tha. Fix: Editor content badlay to post dobara review mein jaye, ready se hatne par approved_by saaf ho. **(Cycle 7 mein fix)**
- [x] 217. [Backend][BUG] Masla: Scheduler recycle copy mein variants aur history kho deta tha, X/LinkedIn version agli copy mein nahi ata tha. Fix: Copy mein variants aur history bhi le jao. **(Cycle 7 mein fix)**
- [x] 218. [Backend][BUG] Masla: Scheduler due posts par limit nahi thi aur do process aik saath chalain to aik post do dafa publish ho sakti thi, claim atomic nahi tha. Fix: Aik round mein 50 tak, queued claim par unique rok, ready se hati post publish na ho. **(Cycle 7 mein fix)**
- [x] 219. [Backend][BUG] Masla: Owner account delete kare to poora workspace aur team posts cascade se ur jatay thay. Fix: Baqi active member naya owner bane, team posts us par transfer hon. **(Cycle 7 mein fix)**
- [x] 220. [Backend][BUG] Masla: Due posts wali list sirf banane walay ko dikhti thi, team admin ko editor ki due post nazar nahi ati thi. Fix: Workspace members ko bhi due list do. **(Cycle 7 mein fix)**
- [x] 221. [Security][IMP] Masla: Team members ki list mein viewer/editor ko sab ki poori email dikhti thi. Fix: Sirf admin/owner poori email dekhain, apni email apni dikhay, baqi chhupi. **(Cycle 7 mein fix)**
- [x] 222. [Backend][BUG] Masla: Connect verify provider doosray platform ka account confirm kar de tab bhi Connected lag jata tha, external id bhi body se ati thi verify jawab se nahi. Fix: Platform mel lazmi, external id verify jawab se lo. **(Cycle 7 mein fix)**
- [x] 223. [Backend][IMP] Masla: MCP posts list mein baghair date wali posts sab se pehle ati theen, asal schedule neeche dab jata tha. Fix: Khali date akhir mein rakho. **(Cycle 7 mein fix)**
- [x] 224. [Design][BUG] Masla: Tool mein 4 jagah aik hi element par do `class` attribute thay, doosri class browser ignore kar deta tha (spacing/bar width lagti hi nahi thi). Fix: Class aik karo. **(Cycle 7 mein fix)**
- [x] 225. [Flows][BUG] Masla: Outreach mein duplicate brand confirm par add ho jata tha, phir backend sync duplicate par poora ruk jata tha. Fix: Duplicate brand add hi na ho, saaf batao. **(Cycle 7 mein fix)**
- [x] 226. [Flows][BUG] Masla: Analytics record ki growth pichla record array ki tartib se leti thi, account aur tareekh nahi dekhti thi. Fix: Pichla record usi account ka, tareekh se pehle wala lo. **(Cycle 7 mein fix)**
- [x] 227. [Flows][BUG] Masla: Sync hash server/user se bandha nahi tha aur chhota djb2 tha, doosray account par login karke push karo to hisa skip ho jata tha aur data server jata hi nahi tha. Fix: Hash scope server+email, SHA-256, login/401 par saaf. **(Cycle 7 mein fix)**
- [x] 228. [UX][IMP] Masla: Server se data lanay par stats/library/inbox khali honay ki warning nahi ati thi, local data chup chaap ur sakta tha. Fix: Har hisay ki khali warning do. **(Cycle 7 mein fix)**

## Cycle 8 (Agent 8, 2026-12-12)

Poora platform dobara dekha: tool, website, backend API/scheduler/MCP, database, PWA/service worker aur saari docs. **20 naye issue milay (229–248)** — 16 BUG, 4 IMP. Kul list ab **248** hai (122 BUG, 126 IMP).
Is cycle mein **22 fix hue**: purani khuli list se 2 (82, 123) aur naye walon se 20 (229–248 saaray). Har fix par tick aur Cycle 8 ka nishan hai. Backend tests **105/105 pass** (pehle 95 thay, Cycle 8 ke 10 naye tests `backend/test/cycle8.test.js` mein hain; app.js, website.js, theme.js, sw.js aur backend ki saari JS files par `node --check` bhi pass).
Sach wala note: 82 aur 123 asal mein band hue — tool ka CSS/JS `app.css`/`app.js`/`theme.js` mein alag hai, website ka `website.css`/`website.js` mein, help/privacy/404 ki apni CSS hai; 149 inline handler data-act delegation par hain, inline style data-dyn se CSSOM par lagta hai, CSP mein kahin unsafe-inline nahi raha. **70 ab bhi khula hai**: asal BulkPublish test Asad ke account connect honay ke baad hoga. **102 ab bhi khula hai**: live SEO check GitHub Pages on honay ke baad hoga. Baqi khulay sirf yehi 2 hain. Asal browser mein visual/mobile check is cycle mein bhi nahi hua, jaanch code, tests aur local serve (saari files 200) se hui hai.
Baray fix sach mein: share link par client approve kare to post ready ho jati hai aur changes par review mein wapis ati hai (235), MCP par viewer ko team ki email nahi dikhti aur wo result nahi badal sakta (229/230), secret walay provider/auth/analytics URL http par nahi chaltay (240), save beech mein rukay to marker se poora data wapis ata hai (243).

- [x] 229. [Security][BUG] Masla: MCP list_team_members viewer/editor ko sab ki poori email deta tha, API par ye Cycle 7 mein band hua tha MCP reh gaya tha. Fix: MCP par bhi sirf admin/owner aur apni email dikhay. **(Cycle 8 mein fix)**
- [x] 230. [Backend][BUG] Masla: MCP update_post_result viewer bhi chala sakta tha, sirf member hona kaafi tha. Fix: Result editor ya us se upar likhay. **(Cycle 8 mein fix)**
- [x] 231. [Security][BUG] Masla: resend-verify par khaas rate limit nahi thi, login wala banda auth webhook par spam bhej sakta tha. Fix: verify wali hi had resend par bhi lagao. **(Cycle 8 mein fix)**
- [x] 232. [Backend][BUG] Masla: reset-password CLI 128 se lamba password laga deta tha lekin login 128 par rokta hai, account band ho jata tha; purana reset token bhi zinda rehta tha. Fix: CLI par 8–128 ki had aur reset token saaf. **(Cycle 8 mein fix)**
- [x] 233. [Backend][BUG] Masla: workspace id ghalat (abc/0) ho to API chup chaap personal workspace khol deta tha, banda ghalat jagah kaam kar sakta tha. Fix: Ghalat id par saaf 404. **(Cycle 8 mein fix)**
- [x] 234. [Backend][BUG] Masla: outreach brand PUT se badal kar duplicate ban jata tha, rok sirf POST par thi. Fix: PUT par bhi duplicate brand 409. **(Cycle 8 mein fix)**
- [x] 235. [Flows][BUG] Masla: share link par client approve/changes dabaye to post par koi asar nahi parta tha, personal post ka audit bhi nahi banta tha. Fix: Approve par date wali post ready, changes par ready post review mein, audit har haal mein. **(Cycle 8 mein fix)**
- [x] 236. [Backend][IMP] Masla: data export mein share links aur un ke comments nahi atay thay, backup adhoora tha. Fix: Export mein share record shamil karo, token hash kabhi nahi. **(Cycle 8 mein fix)**
- [x] 237. [UX][BUG] Masla: do askDialog aik saath khulain to doosra pehlay ka jawab kha jata tha aur pehla promise atka rehta tha. Fix: Dialog line mein lagain, aik ke baad doosra khulay. **(Cycle 8 mein fix)**
- [x] 238. [Flows][BUG] Masla: tool post text 63206 aur pehla comment 2200 characters par kaat deta tha jabke backend 70000/5000 rakhta hai, server se data lanay par text kat jata tha. Fix: Tool ki had backend jitni karo. **(Cycle 8 mein fix)**
- [x] 239. [Backend][BUG] Masla: publish chaltay hue post ready se hat jaye tab bhi recycle copy ban jati thi. Fix: Recycle copy sirf tab jab post asal mein posted hui ho. **(Cycle 8 mein fix)**
- [x] 240. [Security][BUG] Masla: provider verify/refresh, auth webhook aur analytics ke URL http hon to API key/token saaf safar karta tha. Fix: Secret walay URL sirf https (localhost test chalta hai). **(Cycle 8 mein fix)**
- [x] 241. [Security][IMP] Masla: JWT jaanch sirf signature aur expiry dekhti thi, alg aur sub ki shakal nahi. Fix: alg HS256, sub positive integer aur exp asal number lazmi. **(Cycle 8 mein fix)**
- [x] 242. [Backend][IMP] Masla: SQLite par busy_timeout nahi tha, scheduler aur API aik saath likhein to foran SQLITE_BUSY aa sakta tha. Fix: busy_timeout 5 second lagao. **(Cycle 8 mein fix)**
- [x] 243. [Flows][BUG] Masla: saveAll beech mein rukay to tmp files pari rehti theen lekin load unhein parhta hi nahi tha, aadha naya aadha purana data reh sakta tha. Fix: Marker lagao, load par marker ho to tmp wala poora data wapis lagao. **(Cycle 8 mein fix)**
- [x] 244. [Backend][BUG] Masla: JSON body null bhejo to kai endpoints req.body par crash karke 500 dete thay. Fix: Null body ko khali object samjho, saaf 400 aye. **(Cycle 8 mein fix)**
- [x] 245. [Backend][BUG] Masla: OMNI_USER_ID ghalat (abc/0/-1) ho to MCP ajeeb error se girta tha ya ghalat user ban sakta tha. Fix: Positive integer lazmi, warna saaf error aur band. **(Cycle 8 mein fix)**
- [x] 246. [Backend][BUG] Masla: live analytics mustaqbil ki tareekh wala record bhi save kar deta tha aur duplicate platform ginati mein dobara ata tha. Fix: Mustaqbil wala skip, saved list mein har account aik dafa. **(Cycle 8 mein fix)**
- [x] 247. [Backend][IMP] Masla: share comment mein ghalat decision ya ghalat type chup chaap aam comment ban jata tha. Fix: Decision aur type ki sakht jaanch, ghalat par 400. **(Cycle 8 mein fix)**
- [x] 248. [Backend][BUG] Masla: workspace naam object bhejo to "[object Object]" naam ban jata tha aur invite email ki lambai ki had nahi thi. Fix: Naam/email text ho aur email 254 tak. **(Cycle 8 mein fix)**

## Cycle 9 (Agent 9, 2026-12-12)

Poora platform dobara gehrai se dekha, khaas Cycle 8 ke CSP sakht karnay, data-act delegation aur CSS/JS alag files ke baad regression: tool, website, backend API/scheduler/MCP, database, PWA/service worker aur saari docs. **25 naye issue milay (249–273)** — 20 BUG, 5 IMP. Kul list ab **273** hai (143 BUG, 130 IMP; purani ginati mein Cycle 6 ka aik BUG IMP ginna gaya tha, file ke tags se sach ginati yehi hai).
Is cycle mein **25 fix hue** (naye walon se 25, 249–273 saaray). Har fix par tick aur Cycle 9 ka nishan hai. Backend tests **115/115 pass** (pehle 105 thay, Cycle 9 ke 10 naye tests `backend/test/cycle9.test.js` mein hain; app.js, website.js, theme.js, sw.js aur backend ki saari JS files par `node --check` bhi pass).
Sach wala note: Cycle 8 ki delegation mein aik asal regression mila (249, account note save hi nahi hota tha) jo is cycle mein band hua. **70 ab bhi khula hai**: asal BulkPublish test Asad ke account connect honay ke baad hoga. **102 ab bhi khula hai**: live SEO check GitHub Pages on honay ke baad hoga. Baqi khulay sirf yehi 2 hain. Asal browser mein visual/mobile check is cycle mein bhi nahi hua, jaanch code, tests aur local serve se hui hai.
Baray fix sach mein: puranay backend ka token naye address par leak nahi hota (251), backup file se aya address tumhara token kisi aur ke server ko nahi bhej sakta (252), sync pull par team post duplicate nahi banti (250), BulkPublish key http par nahi jati aur result:null published nahi mana jata (253/254), reschedule hui post purani copy se publish nahi hoti (255).

- [x] 249. [Flows][BUG] Masla: Cycle 8 delegation ke baad account note walay khaanay par do data-act thay, browser doosra ignore kar deta tha aur note save hi nahi hota tha. Fix: Doosra kaam data-act2 se, delegation dono chalaye. **(Cycle 9 mein fix)**
- [x] 250. [Flows][BUG] Masla: Server sync mein team posts bhi ati theen, pull par wahi post duplicate ban jati thi aur ginati personal likhi ati thi. Fix: Sync sirf personal, tool bhi team wali alag rakhe. **(Cycle 9 mein fix)**
- [x] 251. [Security][BUG] Masla: Backend address badal kar login karo to puranay server ka token naye server ko Authorization mein chala jata tha. Fix: Login/register/reset/verify par token nahi, address badlay to token saaf. **(Cycle 9 mein fix)**
- [x] 252. [Security][BUG] Masla: Backup import se backend address baghair jaanch lag jata tha aur maujooda token usi address par ja sakta tha. Fix: Address https/localhost jaanch, badlay to token saaf aur dobara login. **(Cycle 9 mein fix)**
- [x] 253. [Security][BUG] Masla: BULKPUBLISH_API_URL http ho to API key saaf safar karti thi, Cycle 8 ki https rok yahan nahi thi. Fix: Secret wala URL sirf https, localhost test chalta hai. **(Cycle 9 mein fix)**
- [x] 254. [Backend][BUG] Masla: BulkPublish jawab mein result:null ya ok:false ho tab bhi post published mani jati thi. Fix: Asal result object ya ok/success true lazmi. **(Cycle 9 mein fix)**
- [x] 255. [Backend][BUG] Masla: Scheduler due list ke baad post edit ya reschedule ho jaye to purani copy publish ho sakti thi. Fix: Publish se pehle taza row aur waqt dobara check, kaam taza post par. **(Cycle 9 mein fix)**
- [x] 256. [Backend][BUG] Masla: Token abhi valid ho aur provider aik dafa jawab na de to account foran reconnect par chala jata tha, scheduler har minute dobara marta tha. Fix: Valid token par connected rahe, dobara try 1 ghantay baad. **(Cycle 9 mein fix)**
- [x] 257. [Backend][BUG] Masla: workspace_id true, [1] ya 0x1 bhejo to Number() usay 1 bana kar workspace 1 khol deta tha. Fix: Sirf asal integer ya digits wala id chale, baqi 404. **(Cycle 9 mein fix)**
- [x] 258. [Backend][BUG] Masla: Connect start/complete par handle, token ya scopes object bhejo to "[object Object]" ban kar save ho jata tha. Fix: Type sakht, text na ho to saaf 400. **(Cycle 9 mein fix)**
- [x] 259. [Backend][BUG] Masla: MCP add_outreach mein sent ki tareekh status_dates mein nahi likhti thi aur result ka be-had bara number SQLite par girta tha. Fix: Sent tareekh lazmi, result par API wali had. **(Cycle 9 mein fix)**
- [x] 260. [Flows][BUG] Masla: Bulk delete team post sirf browser se urata tha, server par reh kar wapis aa jati thi. Fix: Bulk mein team post skip, ginati saaf batao. **(Cycle 9 mein fix)**
- [x] 261. [Flows][BUG] Masla: Server se delete hui team post tool mein pari rehti thi aur team post ki history, variants aur result merge mein nahi atay thay. Fix: Delete hui hatay, saaray hisay merge hon. **(Cycle 9 mein fix)**
- [x] 262. [Flows][BUG] Masla: Duplicate/recycle copy asal post ki history aur variants wali cheez share karti thi, aik badlo to doosri bhi badal jati thi. Fix: Copy par history/variants ki alag naqal. **(Cycle 9 mein fix)**
- [x] 263. [Flows][BUG] Masla: CSV import purani had par text chup chaap kaat deta tha, Excel BOM se pehla header kharab hota tha aur platform limit se lambi post bhi ban jati thi. Fix: BOM saaf, nayi had, limit se lambi line skip gin kar. **(Cycle 9 mein fix)**
- [x] 264. [Security][BUG] Masla: Analytics CSV mein account = se shuru ho to spreadsheet formula ban jata tha, baqi CSV wali rok yahan nahi thi. Fix: Wahi csvCell rok analytics export par bhi. **(Cycle 9 mein fix)**
- [x] 265. [Backend][BUG] Masla: Mustaqbil ka analytics record manual/API se ban kar latest ban jata tha aur be-had bara number sync par girta tha. Fix: Mustaqbil ki tareekh rok, number ki had, card ka sahi key. **(Cycle 9 mein fix)**
- [x] 266. [Mobile][IMP] Masla: Calendar din mein 3 se zyada posts hon to baqi chhup jati theen, "+aur" ka ishara nahi tha. Fix: "+N aur, Queue mein dekho" wala button. **(Cycle 9 mein fix)**
- [x] 267. [UX][BUG] Masla: Delegation mein ghalat data-act ya kharab args par button chup chaap kuch nahi karta tha aur async ghalti kahin nazar nahi ati thi. Fix: Toast mein saaf wajah, async ghalti bhi wahi pakri jaye. **(Cycle 9 mein fix)**
- [x] 268. [Performance][IMP] Masla: Service worker shell mein 404 page aur us ki CSS nahi thi, offline ghalat address par tool khul jata tha. Fix: 404 files shell mein, cache v9. **(Cycle 9 mein fix)**
- [x] 269. [Security][IMP] Masla: Backend har network par sunta tha aur ghalat PORT par ajeeb error ata tha. Fix: Default sirf 127.0.0.1, bahar kholna HOST se jaan boojh kar, PORT ki saaf jaanch. **(Cycle 9 mein fix)**
- [x] 270. [Flows][BUG] Masla: Team post ka result sirf browser mein save hota tha, server par jata hi nahi tha aur pull par ur jata tha. Fix: Result pehle server par, phir yahan. **(Cycle 9 mein fix)**
- [x] 271. [UX][IMP] Masla: Team mein kisi ko owner banana UI se mumkin nahi tha, backend tayyar tha lekin select mein owner tha hi nahi. Fix: Owner option confirm ke saath. **(Cycle 9 mein fix)**
- [x] 272. [UX][IMP] Masla: Dashboard ka minute wala refresh focus aur khuli post history band kar deta tha. Fix: Focus ya khuli history ho to refresh rukay. **(Cycle 9 mein fix)**
- [x] 273. [Flows][BUG] Masla: Share link par Approve/Comment do dafa dabao to do comment ban jatay thay. Fix: Bhejtay hue button band, aik hi dafa jaye. **(Cycle 9 mein fix)**

## Cycle 10 (Agent 10, 2026-12-12)

Poora platform dobara gehrai se dekha: tool (`app.js`/`app.css`/`index.html`), website, backend API/scheduler/MCP/database, PWA/service worker aur saari docs. Khaas Cycle 9 ke sakht id, sync aur publish walay fixon ke aas paas ke rastay asal API chala kar jaanchay. **22 naye issue milay (274–295)** — 19 BUG, 3 IMP. Kul list ab **295** hai (162 BUG, 133 IMP).
Is cycle mein **22 fix hue** (naye walon se 22, 274–295 saaray). Har fix par tick aur Cycle 10 ka nishan hai. Backend tests **123/123 pass** (pehle 115 thay, Cycle 10 ke 8 naye tests `backend/test/cycle10.test.js` mein hain; app.js, website.js, theme.js, sw.js aur backend ki saari JS files par `node --check` bhi pass).
Sach wala note: **70 ab bhi khula hai**, asal BulkPublish test Asad ke account connect honay ke baad hoga. **102 ab bhi khula hai**, live SEO check GitHub Pages on honay ke baad hoga. Baqi khulay sirf yehi 2 hain. Asal browser mein visual/mobile check is cycle mein bhi nahi hua, jaanch code, tests aur local API chala kar hui hai.
Baray fix sach mein: bara offset ab 500 nahi deta (274), ghalat shakal wala id doosra record nahi kholta (275), disconnect ke baad refresh token wapis zinda nahi karta (276), publish ke beech edit hui post posted nahi mani jati (277), service worker doosray projects ke cache nahi urata (282).

- [x] 274. [Backend][BUG] Masla: List par offset=1e20 ya limit=1e2 bhejo to Number() wali narmi se SQLite 500 deta tha ya chup chaap 100 ban jata tha, yehi haal queue, due aur audit par tha. Fix: Page ki sakht jaanch, sirf digits, offset ki had, saaf 400. **(Cycle 10 mein fix)**
- [x] 275. [Backend][BUG] Masla: Post, connection, member aur share ke id 0x1, 1.0 ya true likhne se record 1 khul jata tha, sync mein id:true asal post par qabza kar leta tha aur share days:true aik din ban jata tha. Fix: Har jagah sakht id, share days asal number, tool sync par local id bhejta hi nahi. **(Cycle 10 mein fix)**
- [x] 276. [Security][BUG] Masla: Token refresh chaltay hue account disconnect kar do to refresh khatam honay par naya token save ho kar account wapis connected ho jata tha. Fix: Update sirf tab jab haal aur purana refresh token waisa hi ho, warna naya token save nahi hota. **(Cycle 10 mein fix)**
- [x] 277. [Backend][BUG] Masla: Publish chaltay hue post edit ho jaye to nayi shakl bhi posted mani jati thi aur recycle copy bhi ban jati thi, nayi baat kabhi jati hi nahi thi. Fix: Posted sirf wahi shakl jo gayi thi, badli hui post ready rehti hai. **(Cycle 10 mein fix)**
- [x] 278. [Backend][BUG] Masla: Dobara try ki pehchan sirf post id aur date par thi, edit ke baad retry purani post ki pehchan par ruk sakti thi aur nayi baat published mani ja sakti thi. Fix: Pehchan mein asal content ka hash, baghair edit retry wahi rehti hai. **(Cycle 10 mein fix)**
- [x] 279. [Security][IMP] Masla: Password bhoolne par jawab webhook ke intezaar se dheema hota tha, waqt se pata chal sakta tha ke email ka account hai. Fix: Token save karke jawab foran, bhejna peeche chalta hai. **(Cycle 10 mein fix)**
- [x] 280. [Backend][BUG] Masla: MCP par typo wala argument, maslan workspaceId, chup chaap ignore ho jata tha aur team ki jagah personal post ban jati thi. Fix: Anjaan argument par saaf error, schema mein bhi additionalProperties band. **(Cycle 10 mein fix)**
- [x] 281. [Backend][BUG] Masla: MCP notification ka bhi jawab jata tha, batch array par id ghayab wala ajeeb jawab ata tha aur aik bara chunk saari sahi lines ura deta tha. Fix: Notification khamosh, batch par saaf invalid request, had har line par. **(Cycle 10 mein fix)**
- [x] 282. [Performance][BUG] Masla: Service worker activate honay par origin ke saaray cache ura deta tha, GitHub Pages par doosray projects ke cache bhi isi origin par hotay hain. Fix: Sirf apnay puranay cache urtay hain, cache v10. **(Cycle 10 mein fix)**
- [x] 283. [Flows][BUG] Masla: Calendar drag team post ki date sirf browser mein badal deta tha, posted post bhi hil jati thi aur draft purani date par ready ho kar foran due ho jata tha. Fix: Team/posted drag band, purani date par draft draft hi rehta hai. **(Cycle 10 mein fix)**
- [x] 284. [Flows][BUG] Masla: Queue ka workspace filter select dobara banne se pehle parha jata tha, ghayab workspace ka purana filter khali list dikhata rehta tha jabke select par Sab posts likha ata tha. Fix: Filter select banne ke baad parho. **(Cycle 10 mein fix)**
- [x] 285. [UX][BUG] Masla: Edit wali post ka account ya workspace list mein na ho to save par khamoshi se default account ya personal post ban jati thi. Fix: Ghayab account/workspace option ban kar rehta hai, chuna hua waisa hi rehta hai. **(Cycle 10 mein fix)**
- [x] 286. [Flows][BUG] Masla: Team post server par save ho jaye aur browser save fail ho jaye to dobara dabane par nayi duplicate post ban jati thi. Fix: Edit mode usi server post par rehta hai, dobara save update hota hai. **(Cycle 10 mein fix)**
- [x] 287. [Backend][BUG] Masla: Analytics ka mustaqbil wala ya be-had bara record import/local se aa kar latest ban jata tha, totals par pichlay 7 din likha ata tha chahe range kuch bhi ho, aur account se search nahi hota tha. Fix: Sanitize par rok aur had, totals ka sach wala label, account search. **(Cycle 10 mein fix)**
- [x] 288. [Accessibility][BUG] Masla: Ask dialog ke khaanay ka koi label nahi tha, screen reader ko sirf khaana milta tha sawal nahi. Fix: Dialog aur khaana dono sawal se juray. **(Cycle 10 mein fix)**
- [x] 289. [Mobile][IMP] Masla: Website par theme badlo to browser ka upar wala rang purana rehta tha, tool par ye theek tha website par reh gaya tha. Fix: Website ka theme-color bhi theme ke saath badalta hai. **(Cycle 10 mein fix)**
- [x] 290. [Flows][BUG] Masla: Best time wala button aaj/kal device ke timezone se ginna tha lekin waqt Pakistan ka lagata tha, bahar ke timezone par date aik din idhar udhar ho sakti thi. Fix: Aaj/kal bhi Karachi se ginna hai. **(Cycle 10 mein fix)**
- [x] 291. [UX][IMP] Masla: Caption ki ginati emoji ko do ya zyada character ginna thi, limit ke qareeb post be-wajah roki jati thi aur kata hua hissa emoji ke beech se kat sakta tha. Fix: Grapheme ginati, kata hua hissa bhi poori shakl par katta hai. **(Cycle 10 mein fix)**
- [x] 292. [Flows][BUG] Masla: Backup file mein jo hisa hota hi nahi tha, maslan sirf settings wali file, import par posts, outreach, stats aur bio khali kar deta tha. Fix: Sirf aya hua hisa badalta hai, ghayab hisa data nahi urata. **(Cycle 10 mein fix)**
- [x] 293. [UX][BUG] Masla: UTM lagane par purana UTM dobara lag jata tha, link ke #hash ke baad query ghus jati thi aur jumlay ka full stop link ka hisa ban jata tha. Fix: Asal URL parse karke UTM set hota hai, hash aur rukawat saaf rehtay hain. **(Cycle 10 mein fix)**
- [x] 294. [Flows][BUG] Masla: Bulk mein posted karne par na history likhti thi na recycle copy banti thi, aik post walay rastay se hisaab alag tha. Fix: Bulk posted par bhi history aur recycle copy waisi hi banti hai. **(Cycle 10 mein fix)**
- [x] 295. [Docs][BUG] Masla: Final report ke upar walay hisay mein 53 endpoints, 12 MCP tools aur 85 tests likhay thay jabke neeche 65, 14 aur 115 tha, zinda docs ki ginati aik jaisi nahi thi. Fix: Saari zinda ginati asal par, 65 endpoints, 14 tools, 123 tests. **(Cycle 10 mein fix)**

## Cycle 11 (Agent 11, 2026-12-12)

Poora platform dobara gehrai se dekha: tool (`app.js`/`app.css`/`index.html`), website, backend API/scheduler/MCP/database, PWA/service worker, CLI aur saari docs. Saath chaltay 100-user walay kaam (NAT rate limit, sync_version, idempotency) ko bhi jaancha, usi ke aas paas ke rastay asal API chala kar test kiye. **26 naye issue milay (296–321)** — 25 BUG, 1 IMP. Kul list ab **321** hai (187 BUG, 134 IMP).
Is cycle mein **26 fix hue** (naye walon se 26, 296–321 saaray). Har fix par tick aur Cycle 11 ka nishan hai. Backend tests **140/140 pass** (Cycle 10 ke baad 123 thay, 100-user/real-world walay 7 tests se 130 hue, Cycle 11 ke 10 naye tests `backend/test/cycle11.test.js` mein hain; app.js, website.js, theme.js, sw.js aur backend ki saari JS files par `node --check` bhi pass).
Sach wala note: **70 ab bhi khula hai**, asal BulkPublish test Asad ke account connect honay ke baad hoga. **102 ab bhi khula hai**, live SEO check GitHub Pages on honay ke baad hoga. Baqi khulay sirf yehi 2 hain. Asal browser mein visual/mobile check is cycle mein bhi nahi hua, jaanch code, tests aur local API chala kar hui hai.
Baray fix sach mein: editor share link se khud approve karke admin approval bypass nahi kar sakta (296), scheduler/MCP/share ki tabdeeli par sync_version badhta hai taake purana device posted post dobara ready na karay (297), typo wala field chup chaap ignore nahi hota (300), copy-paste ke usi second wali edit bhi dobara due hoti hai (306).

- [x] 296. [Security][BUG] Masla: Editor apni team post ka share link bana kar khud Approve daba deta tha, post admin approval ke baghair ready ho jati thi, aur editor chala jaye to us ka link admin band bhi nahi kar sakta tha. Fix: Team post share se ready sirf tab jab link admin/owner ne banaya ho, faisla record ho jata hai; link banane wala ya team admin/owner band kar sakta hai. **(Cycle 11 mein fix)**
- [x] 297. [Backend][BUG] Masla: Scheduler post publish karay, MCP post badlay ya share approve ho to sync_version nahi badhta tha, purana device puranay base par push karke posted post ko ready karke dobara publish kar sakta tha. Team post par owner ka version be-wajah badalta tha aur sync ke har insert par alag update hota tha. Fix: Personal tabdeeli par aik dafa bump har rastay se, team post par nahi. **(Cycle 11 mein fix)**
- [x] 298. [Flows][BUG] Masla: Login aur 401 walay rastay par `d.sync_version` likha tha jabke wahan `d` tha hi nahi, ghalti chup chaap pakri jati thi aur puranay sync hash saaf nahi hotay thay. Fix: Dono jagah version null se saaf reset. **(Cycle 11 mein fix)**
- [x] 299. [Performance][BUG] Masla: Rate limit har request par bucket ki saari rows lata tha, api-ip bucket par 6000 rows har dafa ati theen. Fix: Sirf ginati aur sab se purana waqt, COUNT/MIN se. **(Cycle 11 mein fix)**
- [x] 300. [Backend][BUG] Masla: REST par typo wala field, maslan workspce_id, chup chaap ignore ho jata tha aur team ki jagah personal post ban jati thi, sync item mein bhi yehi haal tha. Fix: Anjaan field par saaf 400, sync ke maloom nishaan (id/order waghera) chaltay hain. **(Cycle 11 mein fix)**
- [x] 301. [Backend][BUG] Masla: BulkPublish jawab mein result:[] aye to bhi published mana jata tha, array ko result samajh liya jata tha. Fix: Array result published nahi mana jata. **(Cycle 11 mein fix)**
- [x] 302. [Security][BUG] Masla: Bahar ke provider/analytics ka jawab be-had bara parha jata tha aur BulkPublish error mein API key wapis aye to wo queue detail mein save ho jati thi. Fix: Jawab 1 MB ki had mein, key detail se chhupa di jati hai. **(Cycle 11 mein fix)**
- [x] 303. [Flows][BUG] Masla: Service worker offline par har anjaan rastay par tool khol deta tha, 404 page kabhi ata hi nahi tha, aur naam milne par doosray project ki index.html bhi cache ho sakti thi. Fix: Sirf apnay scope ki shell files, anjaan rastay par 404, cache v11. **(Cycle 11 mein fix)**
- [x] 304. [UX][BUG] Masla: Website ke try walay preview mein emoji do character gina jata tha aur kata hua hissa emoji ke beech se kat sakta tha, tool mein ye theek ho chuka tha website par reh gaya tha. Fix: Website par bhi grapheme ginati. **(Cycle 11 mein fix)**
- [x] 305. [UX][BUG] Masla: Tool mein bulk add, copy-all, CSV import aur pehlay comment ki had par emoji do character gina jata tha, limit ke qareeb post be-wajah rukti thi. Fix: Har jagah charCount wali ginati. **(Cycle 11 mein fix)**
- [x] 306. [Backend][BUG] Masla: updated_at sirf second tak tha, copy-paste ke usi second mein post edit ho to waqt barabar rehta tha aur post dobara publish line mein ati hi nahi thi. Fix: updated_at millisecond tak, queue ka waqt bhi millisecond tak. **(Cycle 11 mein fix)**
- [x] 307. [Security][BUG] Masla: Admin dobara invite bhej kar invite hue admin ka role editor kar sakta tha, jabke naya admin banana us ke ikhtiyar mein nahi tha. Fix: Invite hue admin/owner ka invite sirf owner badalta hai. **(Cycle 11 mein fix)**
- [x] 308. [Flows][BUG] Masla: Personal workspace dhundne par sab se pehla workspace milta tha, doosri team mein invite honay par connections us team mein ja sakti theen. Fix: Personal wohi jis ka owner khud ho, na ho to apna banta hai. **(Cycle 11 mein fix)**
- [x] 309. [Mobile][BUG] Masla: Connect par provider ki screen fetch ke baad khulti thi, mobile browser popup rok deta tha aur banda adhoora reh jata tha. Fix: Screen click ke saath khulti hai, cancel/fail par khali tab band ho jata hai. **(Cycle 11 mein fix)**
- [x] 310. [Flows][BUG] Masla: Team posts 5000 se zyada hon to list adhoori ati thi aur ghayab team post local se delete ho jati thi, aur har load par be-wajah save/render hota tha. Fix: Adhoori list par delete nahi, save sirf asal farq par. **(Cycle 11 mein fix)**
- [x] 311. [Accessibility][BUG] Masla: Koi dialog khula ho to keyboard shortcut peeche wala section badal deta tha. Fix: Dialog khula ho to shortcut nahi chalta. **(Cycle 11 mein fix)**
- [x] 312. [Flows][BUG] Masla: Backup import mein settings pehle lag jati theen, data save fail ho jaye to bhi theme/backend badal jata tha aur token saaf ho jata tha, aur confirm wali baat kehti thi saara data badal jayega jabke sirf aya hua hisa badalta hai. Fix: Settings save ke baad, confirm ki baat sach par. **(Cycle 11 mein fix)**
- [x] 313. [Backend][BUG] Masla: Server band honay par scheduler/database saaf band nahi hotay thay, port busy ho to lamba stack ata tha, aur CRLF wali .env mein value ke akhir mein \r reh jata tha. Fix: SIGTERM/SIGINT par saaf band, port ki saaf wajah, .env ki sakht parhai. **(Cycle 11 mein fix)**
- [x] 314. [Security][BUG] Masla: Reset-password CLI mein password command mein likha jata tha, wo shell history aur process list mein dikhta tha. Fix: Password stdin se parha jata hai, command mein sirf email. **(Cycle 11 mein fix)**
- [x] 315. [Backend][BUG] Masla: Analytics filter mein days=07 ya array wali value Number/String se chup chaap ban jati thi aur from to se aagay ho to khali jawab ata tha, wajah nahi. Fix: Sakht jaanch, saaf 400. **(Cycle 11 mein fix)**
- [x] 316. [Security][BUG] Masla: Share comment ka lamba naam/comment chup chaap kat jata tha aur aik post par be-had share link ban saktay thay. Fix: Had se zyada par saaf mana, aik post par 20 chaltay link ki had. **(Cycle 11 mein fix)**
- [x] 317. [Docs][BUG] Masla: 100-user/real-world walay 7 tests ke baad bhi zinda docs mein 123 tests likha tha, asal ginati 130 ho chuki thi. Fix: Saari zinda ginati asal par, 140 tests. **(Cycle 11 mein fix)**
- [x] 318. [Security][BUG] Masla: Password badalne aur account delete par khaas rate limit nahi thi, chori hue token se current password bar bar azmaya ja sakta tha, aur register/resend ka jawab webhook ke intezaar se dheema hota tha. Fix: Dono par sakht limit, webhook peeche chalta hai. **(Cycle 11 mein fix)**
- [x] 319. [Flows][BUG] Masla: Duplicate confirm khula ho to doosra click doosri post bana sakta tha, aur backend address badal kar push/pull karo to purana server chup chaap chalta tha. Fix: Add post par busy rok, push/pull se pehle address taza parha jata hai. **(Cycle 11 mein fix)**
- [x] 320. [Performance][IMP] Masla: Analytics list mein har row ka pichla record poori list se dhunda jata tha aur command palette har harf par saari posts/brand dobara banata tha. Fix: Pichla record aik map se, palette ki list aik dafa banti hai. **(Cycle 11 mein fix)**
- [x] 321. [UX][BUG] Masla: Team record mein post.approved jaisay code likhay atay thay, invite accept mein workspace number ki jaanch nahi thi. Fix: Record Roman Urdu mein, workspace number sirf number. **(Cycle 11 mein fix)**

## Cycle 12 (Agent 12, 2026-12-12)

Poora platform dobara gehrai se dekha: tool (`app.js`/`app.css`/`index.html`), website, backend API/scheduler/MCP/database/CLI, PWA/service worker, 404 aur saari docs. Mashkook rastay asal API chala kar confirm kiye (editor ka ready post team mein le jana, idempotency replay, do reset aik saath, provider switch, manual connection par publish guard, query coercion). **24 naye issue milay (322–345)** — 22 BUG, 2 IMP. Kul list ab **345** hai (209 BUG, 136 IMP).
Is cycle mein **24 fix hue** (naye walon se 24, 322–345 saaray). Har fix par tick aur Cycle 12 ka nishan hai. Backend tests **151/151 pass** (Cycle 11 ke baad 140 thay, Cycle 12 ke 11 naye tests `backend/test/cycle12.test.js` mein hain; app.js, website.js, theme.js, sw.js aur backend ki saari JS files par `node --check` bhi pass).
Sach wala note: **70 ab bhi khula hai**, asal BulkPublish test Asad ke account connect honay ke baad hoga. **102 ab bhi khula hai**, live SEO check GitHub Pages on honay ke baad hoga. Baqi khulay sirf yehi 2 hain. Asal browser mein visual/mobile check is cycle mein bhi nahi hua, jaanch code, tests aur local API chala kar hui hai.
Baray fix sach mein: editor ready personal post team mein le ja kar approval bypass nahi kar sakta (322), purani Idempotency-Key alag body ya team se hatne ke baad purana record nahi deti (323), reset token aik saath do dafa nahi chalta (324), manual connection par BulkPublish publish nahi hoti (325), pull mein ghayab hisa local data nahi urata aur save fail par sync version aagay nahi badhta (328/329).

- [x] 322. [Security][BUG] Masla: Editor apni ready/posted personal post ko sirf workspace_id bhej kar team mein le jata tha, status body mein tha hi nahi is liye admin approval bypass ho jata tha. Fix: Asal effective status dekha jata hai, editor ready/posted post team mein nahi le ja sakta. **(Cycle 12 mein fix)**
- [x] 323. [Security][BUG] Masla: Wahi Idempotency-Key alag body par purana record wapis kar deti thi, aur team se hatne ke baad bhi purani key se team post mil jati thi. Fix: Body ka fingerprint yaad rehta hai, alag body par 409, replay par access dobara check hota hai. **(Cycle 12 mein fix)**
- [x] 324. [Security][BUG] Masla: Do password reset aik saath ayen to hash ke intezaar mein dono purana token dekh kar chal jatay thay, aur password badalne ke beech logout ho jaye to purani koshish naya token bana sakti thi. Fix: Update sirf tab jab token/token_version ab bhi wahi ho. **(Cycle 12 mein fix)**
- [x] 325. [Backend][BUG] Masla: Scheduler ka publish guard manual/Upload-Post connection ko bhi BulkPublish connected gin leta tha, account BulkPublish par tha hi nahi phir bhi publish ki koshish hoti thi. Fix: Guard sirf provider bulkpublish wala connection ginta hai. **(Cycle 12 mein fix)**
- [x] 326. [Backend][BUG] Masla: Chaltay connection ko doosray provider se dobara connect shuru karne par purana token/external id naye provider ke naam lag jata tha aur status connected hi rehta tha. Fix: Provider badalna hai to pehle disconnect, warna saaf 409. **(Cycle 12 mein fix)**
- [x] 327. [Backend][BUG] Masla: .env sirf server parhta tha, MCP/reset-password/rotate-keys CLI usay parhtay hi nahi thay, is liye .env ka DATABASE_PATH/OMNI_USER_ID un par lagta hi nahi tha aur wo default database/user par chalay jatay thay. Fix: Shared load-env loader teeno par, pehle se set env hamesha jeet-ta hai. **(Cycle 12 mein fix)**
- [x] 328. [Flows][BUG] Masla: Pull ke jawab mein jo hisa tha hi nahi (purana backend), wo bhi local data ura deta tha, posts/outreach/stats/bio khali ho jatay thay. Fix: Sirf aya hua hisa badalta hai, ghayab hisa mehfooz rehta hai. **(Cycle 12 mein fix)**
- [x] 329. [Flows][BUG] Masla: Pull ka data browser mein save fail ho jaye to bhi naya sync_version yaad ho jata tha, agla push puranay local data se server ka naya data ura deta tha aur 409 bhi nahi ata tha. Fix: Sync version save kamyab honay ke baad hi yaad hota hai. **(Cycle 12 mein fix)**
- [x] 330. [Security][BUG] Masla: Backend address khali karke naya address likhne par purana token bach jata tha aur naye server ko chala jata tha, password/query wala address bhi chal jata tha. Fix: Address badlay ya khali ho, token saaf; password/query wala address mana hai. **(Cycle 12 mein fix)**
- [x] 331. [UX][BUG] Masla: 404 page gehray rastay par khulay to us ki relative CSS aur links toot jatay thay, page baghair style ke ata tha aur button ghalat jagah jatay thay. Fix: 404 ke asset/link asal deploy path par absolute hain. **(Cycle 12 mein fix)**
- [x] 332. [Backend][BUG] Masla: Typo wala query filter (stats=ready) ya array/object wali value (status[]=ready) chup chaap poori list de deti thi. Fix: Sirf maloom filter aur sirf text value chalti hai, baqi saaf 400. **(Cycle 12 mein fix)**
- [x] 333. [Security][BUG] Masla: Password wala link (https://user:pass@...) media/bio mein save, share aur export ho jata tha, secret walay URL par bhi aisa address chal jata tha. Fix: Tool, backend, MCP aur scheduler har jagah password wala URL mana hai. **(Cycle 12 mein fix)**
- [x] 334. [Backend][BUG] Masla: Sync mein posts ka hisa na bhejo to ginati mein team posts bhi aa jati theen, report personal se zyada dikhati thi. Fix: Posts ki ginati sirf personal hai. **(Cycle 12 mein fix)**
- [x] 335. [Backend][BUG] Masla: Account delete karne par team post ki publish history aur share link cascade se ur jatay thay, halanke post team ke paas rehti thi. Fix: Dono workspace owner ke naam ho jatay hain, record aur link rehtay hain. **(Cycle 12 mein fix)**
- [x] 336. [Backend][BUG] Masla: MCP par be-had bara id SQLite par gir sakta tha aur publish_queue har row mein poora 70,000 character caption bhejta tha. Fix: Id ki had hai, queue mein caption ka pehla hisa ata hai. **(Cycle 12 mein fix)**
- [x] 337. [Flows][BUG] Masla: Status/bulk-delete ka Undo posts ki list purani lambai par kaat deta tha, beech mein bani nayi posts Undo dabane par ur jati theen. Fix: Undo sirf apni tabdeeli wapis karta hai, nayi posts mehfooz hain. **(Cycle 12 mein fix)**
- [x] 338. [Flows][BUG] Masla: Workspace tez badlo to purana connections/team/queue jawab baad mein aa kar naye workspace ka data daba deta tha. Fix: Har load ka number hai, purana jawab ignore hota hai. **(Cycle 12 mein fix)**
- [x] 339. [UX][BUG] Masla: Ghalat hash (maslan quote wala) openSection ka selector gira deta tha aur section na milay to nav click crash hota tha. Fix: Section naam mila kar dhunda jata hai, ghayab section par crash nahi. **(Cycle 12 mein fix)**
- [x] 340. [Flows][BUG] Masla: Import mein string wali history/variants baghair saaf hue lag jati theen aur true/0x1/-5/1.5 jaisi value id ban jati thi. Fix: Dono shaklon par aik jaisi safai, id sirf asal positive number. **(Cycle 12 mein fix)**
- [x] 341. [UX][BUG] Masla: Lamba account handle aur workspace naam chup chaap kat kar doosra account/naam ban jata tha. Fix: Had se zyada par saaf mana hai, tool aur backend dono par. **(Cycle 12 mein fix)**
- [x] 342. [Security][BUG] Masla: TRUST_PROXY mein abc/-1/1.5 Express ko ja kar ajeeb bartao karta tha, encryption key mein chhupa kachra chup chaap doosri key bana deta tha, aur nayi database puranay code par chup chaap khul jati thi. Fix: Teeno par sakht jaanch aur saaf wajah ke saath rukna. **(Cycle 12 mein fix)**
- [x] 343. [Backend][BUG] Masla: Post ki history object ho to recycle copy banatay hue scheduler girta tha aur publish ho chuki post queue mein failed likhi jati thi. Fix: History array na ho to khali samjhi jati hai, published post published hi rehti hai. **(Cycle 12 mein fix)**
- [x] 344. [Docs][IMP] Masla: .env.example mein provider API keys aur publish timeout tha hi nahi, aur MCP guide baghair version pin kiye npx chalane ko kehti thi. Fix: Saaray env naam example mein, npx par exact version pin ki hidayat. **(Cycle 12 mein fix)**
- [x] 345. [UX][IMP] Masla: Website demo mein Review status Draft walay rang mein dikhta tha aur follow-up button ghalti se dab jaye to wapis nahi hota tha. Fix: Review ka apna rang hai, follow-up dobara dabane se wapis due hota hai. **(Cycle 12 mein fix)**

## Cycle 13 (Agent 13, 2026-12-12)

Poora platform dobara gehrai se dekha: tool (`app.js`/`app.css`/`index.html`), website, backend API/scheduler/MCP/database/CLI, PWA/service worker aur saari docs. Mashkook rastay asal API chala kar confirm kiye (doosray ki personal post team mein kheenchna, sync duplicate server_id, connect truncation, share approve record, mustaqbil ki tareekhein). **26 naye issue milay (346–371)** — 22 BUG, 4 IMP. Kul list ab **371** hai (231 BUG, 140 IMP).
Is cycle mein **26 fix hue** (naye walon se 26, 346–371 saaray). Har fix par tick aur Cycle 13 ka nishan hai. Backend tests **162/162 pass** (Cycle 12 ke baad 151 thay, Cycle 13 ke 11 naye tests `backend/test/cycle13.test.js` mein hain; app.js, website.js, theme.js, sw.js aur backend ki saari JS files par `node --check` bhi pass).
Sach wala note: **70 ab bhi khula hai**, asal BulkPublish test Asad ke account connect honay ke baad hoga. **102 ab bhi khula hai**, live SEO check GitHub Pages on honay ke baad hoga. Baqi khulay sirf yehi 2 hain. Asal browser mein visual/mobile check is cycle mein bhi nahi hua, jaanch code, tests aur local API chala kar hui hai.
Baray fix sach mein: local post/brand/message ke button ab asal id par chaltay hain, 0 par nahi (346), doosray ki personal post apni team mein nahi kheench sakte (347), sync duplicate server record nahi banata (348), account chuna na ho aur kai connected hon to publish ghalat account par nahi jati (362), media links bhi server sync hotay hain (365).

- [x] 346. [Flows][BUG] Masla: Local id uid() se 1 arab se bari banti thi aur numId usay 0 kar deta tha, is liye har local post/brand/message ke Edit/Copy/Delete/Status button 0 id par jatay thay aur kaam hi nahi karte thay. Fix: Local id safe integer tak chalti hai, server id ki had alag hai. **(Cycle 13 mein fix)**
- [x] 347. [Security][BUG] Masla: Admin/owner sirf workspace_id bhej kar kisi doosray ki personal post apni team mein kheench leta tha, asal malik ki list se wo ghayab ho jati thi. Fix: Doosray ki personal post milti hi nahi, sirf apni post team mein jati hai. **(Cycle 13 mein fix)**
- [x] 348. [Backend][BUG] Masla: Sync mein wahi server_id do dafa aye to doosri copy duplicate record ban jati thi. Fix: Duplicate server_id par saaf error, kuch save nahi hota. **(Cycle 13 mein fix)**
- [x] 349. [Backend][BUG] Masla: Connect complete par lambi external id/scopes chup chaap kat kar doosri pehchan ban jati thi, be-had bara token save ho jata tha, provider object bheje to '[object Object]' pehchan ban jati thi. Fix: Teeno par had aur saaf mana hai. **(Cycle 13 mein fix)**
- [x] 350. [Backend][BUG] Masla: Share link se approve honay par post ready ho jati thi lekin approved_by khali rehta tha, approve ka record hi nahi tha. Fix: Team par link banane wala admin/owner, personal par malik approved_by lagta hai. **(Cycle 13 mein fix)**
- [x] 351. [Flows][BUG] Masla: Outreach ki tareekh mustaqbil ki ho sakti thi, follow-up due wala hisaab ulta ho jata tha aur din negative atay thay. Fix: Backend aur MCP dono par mustaqbil ki outreach tareekh mana hai. **(Cycle 13 mein fix)**
- [x] 352. [Flows][BUG] Masla: Mustaqbil ki date wali post posted ho sakti thi, halanke publish hui hi nahi thi. Fix: Backend, MCP aur tool teeno par posted ki date mustaqbil ki nahi hoti, ready/schedule alag hai. **(Cycle 13 mein fix)**
- [x] 353. [Flows][BUG] Masla: Duplicate/recycle copy purani post ka result (reach/saves/clicks) saath le jati thi, nayi draft par purana number dikhta tha. Fix: Har copy khali result se shuru hoti hai. **(Cycle 13 mein fix)**
- [x] 354. [Flows][BUG] Masla: Import sanitize mein ghalat platform Instagram aur ghalat date aaj ban jati thi, order/result/sort had se bahar honay par poora sync gir jata tha, inbox ka anjaan platform sync rok deta tha. Fix: Ghalat record drop hota hai, har number backend wali had mein rehta hai. **(Cycle 13 mein fix)**
- [x] 355. [Flows][BUG] Masla: Team post personal ho jaye to tool se ghayab ho jati thi, aur history/variants ka ulta shape render gira sakta tha. Fix: Local copy personal ban jati hai, history array aur variants object hi chalta hai. **(Cycle 13 mein fix)**
- [x] 356. [Flows][BUG] Masla: Team/connections load hotay hue workspace badal do to purana jawab (audit samait) naye workspace par lag jata tha. Fix: Jawab anay par workspace dobara milaya jata hai, purana jawab ignore hota hai. **(Cycle 13 mein fix)**
- [x] 357. [UX][BUG] Masla: Backend login ho aur connection load na hua ho to disconnect sirf local nishaan hata kar 'disconnect ho gaya' keh deta tha, server par account connected rehta tha. Fix: Pehle server se load, na milay to saaf mana hai, jhooti kamyabi nahi. **(Cycle 13 mein fix)**
- [x] 358. [UX][BUG] Masla: '@handle' aur 'handle' do alag account ginay jatay thay, connect list mein wohi account do dafa ata tha. Fix: Handle milan @ aur baray chhotay harf ke baghair hota hai. **(Cycle 13 mein fix)**
- [x] 359. [Flows][BUG] Masla: Analytics record edit mein platform/date/account badal do to purana record bhi reh jata tha aur naya bhi ban jata tha. Fix: Edit wala purana record hat kar naya lagta hai, cancel par purana wapis rehta hai. **(Cycle 13 mein fix)**
- [x] 360. [Security][BUG] Masla: Backup file se password/query/hash wala backend address lag jata tha aur lamba address kat kar lagta tha. Fix: Backup wala address bhi wohi jaanch se guzarta hai jo haath se likha address guzarta hai. **(Cycle 13 mein fix)**
- [x] 361. [Security][BUG] Masla: Share link mein password/query/hash wala backend address chal jata tha, token ghalat jagah ja sakta tha. Fix: Aisa address share view mein bhi mana hai. **(Cycle 13 mein fix)**
- [x] 362. [Backend][BUG] Masla: Post mein account chuna na ho aur us platform ke kai account connected hon to publish kis account par jayegi ye saaf nahi tha. Fix: Aisi post copy-paste mein rukti hai, account chunne ka kehti hai. **(Cycle 13 mein fix)**
- [x] 363. [Performance][IMP] Masla: Analytics summary saaray record memory mein lata tha, series jawab mein 365 tak thi lekin query be-had thi. Fix: Har platform+account ke aakhri 365 record atay hain, kul ginati asal rehti hai. **(Cycle 13 mein fix)**
- [x] 364. [Performance][IMP] Masla: Publish queue API har row mein poora 70,000 character caption bhejti thi. Fix: Queue mein caption ka pehla hisa ata hai, MCP ki tarah. **(Cycle 13 mein fix)**
- [x] 365. [Flows][BUG] Masla: Media links server sync hotay hi nahi thay, doosray device par ghayab thay; library pull naam/text kaat deta tha aur template/note kind hashtag ban jata tha, agla push server ka data chhota kar deta tha. Fix: Media link library note ban kar sync hota hai, pull asal had aur kind mehfooz rakhta hai. **(Cycle 13 mein fix)**
- [x] 366. [Copy][IMP] Masla: Website FAQ kehta tha MCP connect karo to direct publishing chalegi, halanke asal account par test hua hi nahi tha, aur 'no limits' wala dawa bhi sach nahi tha. Fix: Copy sach par hai, test na honay ki baat saaf likhi hai. **(Cycle 13 mein fix)**
- [x] 367. [Security][BUG] Masla: Login aur register aik hi rate-limit bucket thay, register ki koshishain asal login rok deti theen; forgot/reset aur verify/resend ka bhi yehi haal tha. Fix: Har kaam ka bucket alag hai. **(Cycle 13 mein fix)**
- [x] 368. [Security][BUG] Masla: Baghair token_version (tv) wala JWT bhi chal jata tha aur sub ki koi had nahi thi. Fix: tv asal number lazmi hai, sub had mein hai, naya token tv ke saath banta hai. **(Cycle 13 mein fix)**
- [x] 369. [Flows][BUG] Masla: Import mein duplicate brand, duplicate server_id aur anjaan connected nishaan reh jatay thay, sync rukta tha ya ginati phoolti thi. Fix: Pehla record rehta hai, duplicate ka server link tootta hai, anjaan nishaan nahi rehta. **(Cycle 13 mein fix)**
- [x] 370. [Backend][BUG] Masla: MCP par '@handle'/'handle' do account atay thay aur khali/mustaqbil tareekh wala analytics record sab se taza ban jata tha. Fix: Account milan @ ke baghair hai, taza record asal tareekh wala hai. **(Cycle 13 mein fix)**
- [x] 371. [UX][IMP] Masla: Queue search account ya team ke naam se post nahi dhundti thi. Fix: Search account aur workspace naam bhi dekhti hai. **(Cycle 13 mein fix)**

## Cycle 14 (Agent 14, 2026-12-12)
- [x] 372. [Backend][BUG] Masla: Copy-paste mein atki post account connect honay ya kai-account masla hal honay par bhi due nahi hoti thi, sirf post edit karna parta tha. Fix: Guard dobara check hota hai, hal ho to post khud due hai, na ho to har minute nayi row nahi banti. **(Cycle 14 mein fix)**
- [x] 373. [Backend][BUG] Masla: Teen dafa fail hui post theek karke edit karne par bhi hamesha ruki rehti thi. Fix: Edit ke baad (updated_at aagay) post dobara due hoti hai. **(Cycle 14 mein fix)**
- [x] 374. [Backend][BUG] Masla: BulkPublish result ke andar ok:false ya status:failed aye to bhi published mana jata tha. Fix: Andar wali nakami bhi nakami hai. **(Cycle 14 mein fix)**
- [x] 375. [Security][BUG] Masla: Ready team post ka content approve karne walay ke ilawa koi admin badlay to purani approval nayi baat par lag jati thi. Fix: Aisi tabdeeli post ko review mein wapis le jati hai, status ready saath bhejna nayi approval hai. **(Cycle 14 mein fix)**
- [x] 376. [Security][BUG] Masla: Editor apnay share link se changes daba kar admin ki ready post review mein gira deta tha, approve wali rok yahan nahi thi. Fix: Status sirf admin/owner ke banaye link se badalta hai, comment record ho jata hai. **(Cycle 14 mein fix)**
- [x] 377. [Backend][BUG] Masla: Backend par '@handle' aur 'handle' do connection/account ban jatay thay, guard ko kai account nazar atay thay. Fix: Milan @ aur baray chhotay harf ke baghair hai, connect/accounts/sync teeno par. **(Cycle 14 mein fix)**
- [x] 378. [Security][BUG] Masla: memberRole workspace_id true ya [1] ko Number() se workspace 1 bana deta tha aur ghalat type par 403 ata tha. Fix: Sirf asal integer id chalti hai, ghalat type par saaf 400. **(Cycle 14 mein fix)**
- [x] 379. [Backend][BUG] Masla: Analytics refresh mein 100 se zyada record chup chaap ghayab ho jatay thay. Fix: Baqi record skipped mein wajah ke saath report hotay hain. **(Cycle 14 mein fix)**
- [x] 380. [Backend][BUG] Masla: Analytics mein '@Pixel' aur 'pixel' do alag series ban jatay thay, tool aur backend dono par. Fix: Milan @ ke baghair hai, likha naam waisa rehta hai. **(Cycle 14 mein fix)**
- [x] 381. [Backend][BUG] Masla: Backend/MCP par X ki 70,000 character post ready ho jati thi, platform limit sirf tool mein thi. Fix: Ready/posted par har platform ki limit backend aur MCP dono par hai. **(Cycle 14 mein fix)**
- [x] 382. [Flows][BUG] Masla: X/LinkedIn post ki apni variant shakl scheduler, preview aur copy mein ignore hoti thi, asal lamba caption jata tha. Fix: Publish, preview aur copy teeno variant wali shakl istemal karte hain. **(Cycle 14 mein fix)**
- [x] 383. [Backend][BUG] Masla: History object ya variants array backend par save ho jatay thay, shakal ki jaanch nahi thi. Fix: History tareekh/baat wali list, variants limit mein text wala object lazmi hai. **(Cycle 14 mein fix)**
- [x] 384. [UX][BUG] Masla: Outreach, inbox, custom set, media, bio aur analytics account ki lambai tool mein check nahi hoti thi, sync baad mein rukta tha. Fix: Har khaanay ki had wahin saaf batai jati hai. **(Cycle 14 mein fix)**
- [x] 385. [UX][BUG] Masla: Owner ko neeche karna UI se mumkin nahi tha, do owner hon to bhi select nahi ata tha. Fix: Owner par bhi role select hai, confirm ke saath, aakhri owner server rokta hai. **(Cycle 14 mein fix)**
- [x] 386. [UX][BUG] Masla: Connection load na hua ho to disconnect confirm do dafa mangta tha. Fix: Doosri dafa confirm nahi mangta. **(Cycle 14 mein fix)**
- [x] 387. [Security][BUG] Masla: Logout ya doosray account se login par puranay connected nishaan reh jatay thay, naya account connected dikhta tha. Fix: Auth badalnay par nishaan saaf hotay hain. **(Cycle 14 mein fix)**
- [x] 388. [UX][IMP] Masla: Calendar ka mahina Sunday se aur hafta Monday se shuru hota tha. Fix: Dono Monday se shuru hotay hain. **(Cycle 14 mein fix)**
- [x] 389. [Flows][BUG] Masla: CSV import duplicate post, mustaqbil ki posted post aur kharab date/media chup chaap theek karke add kar deta tha. Fix: Aisi line skip hoti hai aur ginati mein ati hai. **(Cycle 14 mein fix)**
- [x] 390. [Performance][IMP] Masla: MCP list_posts 200 posts ka poora 70,000 character caption bhejta tha. Fix: Pehla hisa aur asal lambai ati hai. **(Cycle 14 mein fix)**
- [x] 391. [Backend][BUG] Masla: MCP pehli setup par user banta tha lekin personal workspace nahi, ghalat email par lamba stack ata tha. Fix: Workspace bhi banta hai, email ki saaf jaanch hai. **(Cycle 14 mein fix)**
- [x] 392. [Docs][IMP] Masla: .env.example mein TOKEN_REFRESH_URL, OMNI_USER_EMAIL aur OLD_TOKEN_ENCRYPTION_KEY thay hi nahi. Fix: Teeno naam example mein hain. **(Cycle 14 mein fix)**
- [x] 393. [Backend][BUG] Masla: Kharab URL encoding par server 500 deta tha. Fix: Client ghalti par saaf 400 ata hai. **(Cycle 14 mein fix)**
- [x] 394. [Backend][BUG] Masla: Mustaqbil wala purana analytics record summary aur tool range mein latest ban jata tha. Fix: Mustaqbil ka record dono jagah bahar hai. **(Cycle 14 mein fix)**
- [x] 395. [Security][BUG] Masla: Viewer team ki due posts aur publish queue ki andar wali detail dekh leta tha. Fix: Due/queue team hisa sirf editor se upar ko dikhta hai, MCP par bhi. **(Cycle 14 mein fix)**
- [x] 396. [Backend][BUG] Masla: Sync mein aik jaisi do posts par doosri copy pehli row se takrati thi, purani doosri row delete ho kar nayi banti thi aur id/history kho jata tha. Fix: Har copy apni purani row se milti hai. **(Cycle 14 mein fix)**
- [x] 397. [Performance][IMP] Masla: Idempotency keys hamesha rehti theen, table phoolta rehta tha. Fix: 30 din se purani key saaf ho jati hai. **(Cycle 14 mein fix)**

## Cycle 15 (Agent 15, 2026-12-12)
- [x] 398. [Backend][BUG] Masla: Publish ho chuki post edit/reschedule karke ready karo to published wali queue row hamesha rokti thi, nayi shakl kabhi due nahi hoti thi. Fix: Published row sirf tab rokti hai jab post us ke baad edit na hui ho. **(Cycle 15 mein fix)**
- [x] 399. [Flows][BUG] Masla: Post ki qism aur timezone tool bhejta tha lekin backend field pehchanta hi nahi tha, sync girta tha, reload par dono ghayab thay aur scheduler har waqt Karachi samajhta tha. Fix: Dono asal column/field hain, tool/team/MCP/CSV mein rehtay hain, due waqt post ke timezone se badal kar check hota hai (Dubai 09:00 = Karachi 10:00). **(Cycle 15 mein fix)**
- [x] 400. [Security][BUG] Masla: Workspace delete honay par team ki ready post personal ready ban jati thi, purana share link chalta rehta tha aur editor ka link approve bhi kar sakta tha. Fix: Ready wapis draft, approval saaf, share link band, confirm mein connected accounts band honay ki baat bhi hai. **(Cycle 15 mein fix)**
- [x] 401. [Backend][BUG] Masla: Outreach mein '@brand' aur 'brand' do alag brand ban jatay thay, API/sync/MCP teeno par. Fix: Milan @ ke baghair hai, teeno jagah. **(Cycle 15 mein fix)**
- [x] 402. [Backend][BUG] Masla: Guzri hui token expiry par bhi connection 'connected' lag jata tha, phir pehli list par reconnect ban jata tha. Fix: Guzri expiry par saaf mana hai, connected nahi lagta. **(Cycle 15 mein fix)**
- [x] 403. [Backend][BUG] Masla: Refresh par provider guzri hui expiry bheje to account connected rehta tha aur scheduler har minute provider ko maarta tha. Fix: Aisi soorat mein reconnect_needed lagta hai, loop band hai. **(Cycle 15 mein fix)**
- [x] 404. [UX][BUG] Masla: Facebook wali lambi variant tool mein 3,000 par kat jati thi, edit mein doosray platforms ki variant ur jati thi, aur X/LinkedIn variant limit se lambi ho to poora sync girta tha. Fix: Variant apnay platform ki limit tak rehti hai, edit baqi variant mehfooz rakhta hai, limit ki jaanch composer mein hi hai. **(Cycle 15 mein fix)**
- [x] 405. [Flows][BUG] Masla: Phone se lagi photo preview mein poora base64 text chapta tha, reload par ghayab ho jati thi aur sync poora posts hisa gira deta tha. Fix: Photo preview asal tasveer hai, reload par rehti hai, sync mein wo hisa nahi jata aur saaf note ata hai, team post par pehle hi link manga jata hai. **(Cycle 15 mein fix)**
- [x] 406. [UX][BUG] Masla: Analytics mein '@Pixel' aur 'pixel' ke alag card/series bantay thay, backend theek honay ke bawajood tool mein hisaab alag tha. Fix: Tool mein bhi milan @ ke baghair hai, card aur pichla record dono par. **(Cycle 15 mein fix)**
- [x] 407. [Security][BUG] Masla: Account ka naam badalne se platform toot jata tha, anjaan platform wala account connect bhi nahi hota tha aur sync bhi girata tha, aur naam aria-label mein baghair escape jata tha. Fix: Naam par platform ka agla hisa rehta hai, anjaan platform/duplicate saaf mana hai, kharab record load par saaf hota hai, naam escape hai. **(Cycle 15 mein fix)**
- [x] 408. [Backend][BUG] Masla: MCP par editor doosray member ki post ka result badal deta tha aur MCP wali har post sort_order 0 par ghul jati thi. Fix: Editor sirf apni post ka result likhta hai, nayi post line ke akhir mein lagti hai. **(Cycle 15 mein fix)**
- [x] 409. [Flows][BUG] Masla: Share link par client asal caption dekhta tha lekin publish variant shakl hoti thi, approve ghalat baat par lagta tha. Fix: Client wohi shakl dekhta hai jo publish hogi, timezone bhi dikhta hai, naam/comment ki had bhi wahin check hoti hai. **(Cycle 15 mein fix)**
- [x] 410. [UX][BUG] Masla: Bulk copy asal caption deti thi variant nahi, bulk ready aur calendar drag limit se lambi post ready kar dete thay. Fix: Copy variant wali hai, limit se lambi post bulk/drag par ready nahi hoti. **(Cycle 15 mein fix)**
- [x] 411. [Flows][BUG] Masla: CSV export/import mein qism, timezone, variant aur result kho jatay thay, ghalat status/time/recycle chup chaap theek ho jatay thay aur lambi value kat jati thi. Fix: Saaray khaanay roundtrip hotay hain, ghalat line skip hoti hai. **(Cycle 15 mein fix)**
- [x] 412. [UX][IMP] Masla: Backup mein apnay add kiye accounts, naam ki tabdeeli, queue waqt aur timezone jatay hi nahi thay, import mein skip ginati bhi adhoori thi. Fix: Ye sab backup mein hai, import jaanch kar lagata hai aur skip ki poori ginati deta hai. **(Cycle 15 mein fix)**
- [x] 413. [Docs][IMP] Masla: BACKEND.md ki heading 65/66 endpoints kehti thi, baqi docs 68 kehtay thay. Fix: Heading asal ginati par hai (68 endpoints, health alias samait 69 paths), test ginati bhi har zinda doc mein aik hai. **(Cycle 15 mein fix)**
- [x] 414. [Performance][IMP] Masla: Shell badal gaya lekin service worker cache purana v14 tha, offline par purani file chal sakti thi. Fix: Cache v15 hai. **(Cycle 15 mein fix)**
- [x] 415. [UX][BUG] Masla: Queue retry kuch clear na karay to bhi 'dobara line mein lag gayi' keh deta tha. Fix: Jawab sach batata hai, copy-paste wali post ke liye asal wajah aur agla qadam bhi. **(Cycle 15 mein fix)**
- [x] 416. [UX][BUG] Masla: Outreach note, inbox jawab aur hashtag set lamba ho to chup chaap kat jata tha. Fix: Had se lamba ho to saaf mana hai, kuch save nahi hota. **(Cycle 15 mein fix)**
- [x] 417. [Backend][BUG] Masla: Search mein '%' ya '_' likhne par poori list aa jati thi, wohi harf nahi dhoonda jata tha. Fix: Search likha hua harf hi dhoondti hai. **(Cycle 15 mein fix)**
- [x] 418. [Backend][BUG] Masla: CORS_ORIGINS mein origin ke akhir par '/' likh dene se match kabhi hota hi nahi tha aur browser chup chaap rok deta tha. Fix: Akhir wala slash saaf ho jata hai. **(Cycle 15 mein fix)**
- [x] 419. [Security][BUG] Masla: Verify/reset/invite token ghalat type ya be-had lamba ho to bhi hash wala rasta chalta tha, saaf jaanch nahi thi. Fix: Sirf had ke andar wala text token chalta hai, baqi saaf 400 hai. **(Cycle 15 mein fix)**
- [x] 420. [UX][IMP] Masla: Library search media links ko dhoondti hi nahi thi. Fix: Media link bhi search mein atay hain. **(Cycle 15 mein fix)**
- [x] 421. [UX][IMP] Masla: Follow-up due ki khabar sirf page khulne par check hoti thi, page khula rahe to nayi due ka pata nahi chalta tha. Fix: Ghantay mein aik dafa check hota hai, din mein aik hi khabar jati hai. **(Cycle 15 mein fix)**
- [x] 422. [UX][BUG] Masla: Connect mein handle ki jagah poora profile link likh dene se aisi pehchan banti thi jo post ke account se kabhi milti hi nahi thi, publish hamesha copy-paste rehta tha. Fix: Link wala handle tool aur backend dono par saaf mana hai. **(Cycle 15 mein fix)**
- [x] 423. [UX][IMP] Masla: Workspace rename par purana naam khali khaanay mein dobara likhna parta tha. Fix: Purana naam pehle se likha ata hai. **(Cycle 15 mein fix)**

## Cycle 16 (Agent 16, 2026-12-12)
- [x] 424. [Security][BUG] Masla: Ready team post ki qism ya timezone badalne par purani approval nayi baat par lag jati thi, content wali list mein ye dono thay hi nahi. Fix: Dono content hain, tabdeeli post ko review mein wapis le jati hai. **(Cycle 16 mein fix)**
- [x] 425. [Security][BUG] Masla: Share link approve platform limit se lambi draft ko ready kar deta tha, backend wali limit yahan bypass thi. Fix: Approve se pehle wahi limit jaanch chalti hai, lambi post draft hi rehti hai. **(Cycle 16 mein fix)**
- [x] 426. [Backend][BUG] Masla: Publish chaltay hue variant, timezone, qism ya recycle badal jaye to nayi shakl bhi posted mani jati thi, beech-wali tabdeeli ki jaanch in par thi hi nahi. Fix: Jaanch in sab par hai, nayi shakl ready rehti hai. **(Cycle 16 mein fix)**
- [x] 427. [Backend][BUG] Masla: Fail ginati saari purani koshishon par thi, edit se pehle 2 fail hon to edit ke baad aik fail par post hamesha ruk jati thi. Fix: Ginati sirf aakhri edit ke baad wali fail par hai. **(Cycle 16 mein fix)**
- [x] 428. [Backend][BUG] Masla: Idempotency fingerprint field order par tha, wahi retry doosri tartib mein aye to alag data keh kar 409 milta tha. Fix: Fingerprint tartib se azad hai. **(Cycle 16 mein fix)**
- [x] 429. [Backend][BUG] Masla: MCP create_post mein account ki jagah poora profile link chal jata tha, tool/backend wali rok MCP par nahi thi aur publish guard kabhi milta hi nahi tha. Fix: MCP par bhi link wala handle saaf mana hai. **(Cycle 16 mein fix)**
- [x] 430. [Backend][BUG] Masla: MCP list_accounts guzri expiry walay account ko connected dikhata tha. Fix: Expiry guzar jaye to connected nahi dikhta. **(Cycle 16 mein fix)**
- [x] 431. [UX][BUG] Masla: X/LinkedIn post ka asal caption lamba ho lekin apni variant chhoti ho to composer phir bhi rok deta tha, halanke publish variant hoti hai. Fix: Limit publish honay wali shakl par lagti hai. **(Cycle 16 mein fix)**
- [x] 432. [Security][BUG] Masla: Account delete ka password aam text khaanay mein likha ata tha, screen par saaf dikhta tha. Fix: Password wala khaana hai, likha chhupa rehta hai. **(Cycle 16 mein fix)**
- [x] 433. [Flows][BUG] Masla: Server se pull par 500 se zyada apnay set/media aur 1000 se zyada bio link yahan kat jatay thay, agla push server ka baqi data ura deta tha. Fix: Had server wali 5000 hai, pull par kuch nahi kat-ta. **(Cycle 16 mein fix)**
- [x] 434. [UX][BUG] Masla: Dashboard chart par '@Pixel' aur 'pixel' do alag series bantay thay, analytics card theek honay ke bawajood. Fix: Dashboard par bhi milan @ ke baghair hai. **(Cycle 16 mein fix)**
- [x] 435. [Flows][BUG] Masla: Din ginati device ke local waqt par thi, DST walay 23 ghantay ke din par kal wala follow-up aaj due nahi banta tha. Fix: Ginati tareekh par hai, ghanton par nahi. **(Cycle 16 mein fix)**
- [x] 436. [Flows][BUG] Masla: CSV import caption ke beech walay quote ko khaanay ka quote samajh kar caption kharab kar deta tha. Fix: Quote sirf khaanay ki shuruaat par khaas hai, beech wala caption ka hisa hai. **(Cycle 16 mein fix)**
- [x] 437. [UX][BUG] Masla: Queue waqt mein 99:99 jaisa waqt bhi save ho jata tha aur duplicate waqt bhi rehtay thay. Fix: Sirf asal waqt, aik dafa, tartib mein save hota hai. **(Cycle 16 mein fix)**
- [x] 438. [UX][BUG] Masla: Media file mein koi bhi file lag jati thi aur wahi photo dobara chunna kaam nahi karta tha. Fix: Sirf photo/video chalti hai, file khaana har dafa saaf hota hai. **(Cycle 16 mein fix)**
- [x] 439. [UX][BUG] Masla: Account note 500 se lamba likho to reload par chup chaap kat jata tha. Fix: Had se lamba note wahin saaf mana hai, kuch save nahi hota. **(Cycle 16 mein fix)**
- [x] 440. [UX][BUG] Masla: Account edit karke doosray account wala handle likh dene se duplicate account ban jata tha. Fix: Edit par bhi duplicate saaf mana hai. **(Cycle 16 mein fix)**
- [x] 441. [UX][IMP] Masla: Queue search date, media link aur variant shakl ko dhoondti hi nahi thi. Fix: Teeno search mein atay hain. **(Cycle 16 mein fix)**
- [x] 442. [UX][IMP] Masla: Outreach search note, website masla, jawab aur agli karwai ko dhoondti hi nahi thi. Fix: Chaaron search mein atay hain. **(Cycle 16 mein fix)**
- [x] 443. [Backend][BUG] Masla: Sync mein account/analytics ka '@Pixel' aur 'pixel' alag record samjha jata tha, purani row delete ho kar nayi banti thi aur id kho jata tha. Fix: Milan @ aur baray chhotay harf ke baghair hai, wahi row update hoti hai. **(Cycle 16 mein fix)**
- [x] 444. [Backend][BUG] Masla: Analytics refresh mein wahi record do dafa aye to doosra pehlay ko chup chaap badal deta tha, report mein pata hi nahi chalta tha. Fix: Doosra skipped mein wajah ke saath report hota hai, pehla rehta hai. **(Cycle 16 mein fix)**
- [x] 445. [Security][BUG] Masla: Pending connection par refresh dabane se wo connected ban jata tha, connect mukammal hue baghair. Fix: Pending par refresh saaf mana hai. **(Cycle 16 mein fix)**
- [x] 446. [Security][BUG] Masla: Member team choray ya nikala jaye to us ke banaye share link chaltay rehtay thay. Fix: Janay par us ke team share link band ho jatay hain. **(Cycle 16 mein fix)**
- [x] 447. [Backend][IMP] Masla: MCP list_posts pehli 50/200 posts par atka tha, agli posts dekhne ka rasta hi nahi tha. Fix: Offset hai, agli posts milti hain. **(Cycle 16 mein fix)**
- [x] 448. [Backend][BUG] Masla: .env file ki shuruaat par BOM ho to pehli setting parhi hi nahi jati thi, aur shell mein khali set ki hui value .env badal deti thi. Fix: BOM saaf hota hai, pehle se set value (khali bhi) jeet-ti hai. **(Cycle 16 mein fix)**
- [x] 449. [Docs][IMP] Masla: Code comment mein Cycle 15 ka issue number 424 likha tha jo tha hi nahi, aur shell badalnay par cache purana v15 tha. Fix: Number 422 hai, cache v16 hai, test ginati har zinda doc mein 189 hai. **(Cycle 16 mein fix)**

## Cycle 17 (Agent 17, 2026-12-12)
- [x] 450. [Security][BUG] Masla: Owner team choray aur doosra owner ho to workspace ka owner_id janay walay par atka rehta tha, scheduler guard ghalat banday ko dekhta tha. Fix: Janay par owner_id baqi owner par chala jata hai. **(Cycle 17 mein fix)**
- [x] 451. [Security][BUG] Masla: Member team choray, nikala jaye ya account delete karay to us ke connect kiye social account team ke paas chaltay rehtay thay. Fix: Janay par us ke connection band, token delete ho jatay hain. **(Cycle 17 mein fix)**
- [x] 452. [Backend][BUG] Masla: Analytics record edit karke account '@Pixel' se 'pixel' kar dene se duplicate series ban jati thi, rok sirf naye record par thi. Fix: Edit par bhi duplicate saaf mana hai. **(Cycle 17 mein fix)**
- [x] 453. [Backend][BUG] Masla: Variants ki had 20,000 thi, Facebook wali 30,000 character variant save/sync hi nahi hoti thi halanke platform limit 63,206 hai. Fix: Had 200,000 hai, har variant apni platform limit mein rehti hai. **(Cycle 17 mein fix)**
- [x] 454. [Flows][BUG] Masla: Backup/pull mein khali naam wala bio link reh jata tha aur agla push poora sync gira deta tha. Fix: Khali naam wala link yahin drop hota hai. **(Cycle 17 mein fix)**
- [x] 455. [UX][BUG] Masla: Queue ke manual order mein aik jaisi date wali posts ki tartib har render par badal sakti thi, muqabla barabar par bhi 'baad mein' kehta tha. Fix: Barabar date par id tartib tay karta hai. **(Cycle 17 mein fix)**
- [x] 456. [Flows][BUG] Masla: 'Media:' naam wala apna note pull par media link ban jata tha, asal note kho jata tha. Fix: Media link ki apni kind hai, purana note wala tareeqa bhi parha jata hai. **(Cycle 17 mein fix)**
- [x] 457. [Security][BUG] Masla: CSV mein space ke baad '=' se shuru honay wali value formula ban sakti thi aur CR wali value baghair quote ke line tor deti thi. Fix: Dono par rok hai, tool aur backend dono par. **(Cycle 17 mein fix)**
- [x] 458. [UX][IMP] Masla: Queue search waqt, timezone aur post ki qism ko dhoondti hi nahi thi. Fix: Teeno search mein atay hain. **(Cycle 17 mein fix)**
- [x] 459. [Backend][BUG] Masla: MCP list_connections guzri expiry walay account ko connected jaisa dikhata tha, connected nishaan tha hi nahi. Fix: Connected nishaan expiry dekh kar ata hai. **(Cycle 17 mein fix)**
- [x] 460. [Backend][IMP] Masla: MCP list_outreach, list_inbox aur publish_queue pehli list par atkay thay, purani cheezain dekhne ka rasta nahi tha. Fix: Teeno par limit/offset hai. **(Cycle 17 mein fix)**
- [x] 461. [Backend][BUG] Masla: .env mein wahi key do dafa ho to pehli value atki rehti thi, aur value ke akhir wala '# comment' bhi value mein ghus jata tha. Fix: Aakhri value lagti hai, comment alag hota hai, shell wali value phir bhi jeet-ti hai. **(Cycle 17 mein fix)**
- [x] 462. [Backend][BUG] Masla: Server ka port busy ho tab bhi scheduler pehle chal jata tha aur publish round ho jata tha, server chala hi nahi hota tha. Fix: Scheduler server sunna shuru honay ke baad chalta hai. **(Cycle 17 mein fix)**
- [x] 463. [Security][IMP] Masla: Reset-password CLI mein likha password terminal par saaf dikhta tha. Fix: Terminal par likha chhupa rehta hai, pipe wala tareeqa waisa hi hai. **(Cycle 17 mein fix)**
- [x] 464. [Security][BUG] Masla: Disconnect ke baad bhi scopes aur connect tareekh pari rehti thi, band account connected jaisa lagta tha. Fix: Disconnect par dono saaf ho jatay hain. **(Cycle 17 mein fix)**
- [x] 465. [Security][BUG] Masla: Pending/reconnect connection doosray provider par shuru karne se puranay provider ka token aur pehchan pari rehti thi, connect adhoora reh jaye to bhi. Fix: Provider badaltay hi purana token/pehchan saaf ho jata hai. **(Cycle 17 mein fix)**
- [x] 466. [Backend][BUG] Masla: Platform baghair analytics record ban jata tha aur summary mein kabhi dikhta hi nahi tha. Fix: Platform lazmi hai. **(Cycle 17 mein fix)**
- [x] 467. [Backend][BUG] Masla: Backend aur MCP par emoji do character gina jata tha, 500 emoji wala note had se bahar keh kar ruk jata tha aur tool mein kat jata tha. Fix: Har jagah grapheme ginati hai. **(Cycle 17 mein fix)**
- [x] 468. [UX][BUG] Masla: Pehle se ready post par share approve karne par 'team admin bhi dekhega' ata tha, halanke post ready thi. Fix: Approve sach mein approved mana jata hai. **(Cycle 17 mein fix)**
- [x] 469. [Security][BUG] Masla: Editor ready post edit karke khud draft bheje to post zabardasti review mein chali jati thi, us ki marzi nahi chalti thi. Fix: Editor ka bheja draft/review waisa hi rehta hai. **(Cycle 17 mein fix)**
- [x] 470. [Copy][BUG] Masla: Band brand dobara shuru karne par likha ata tha purani tareekhein history mein rahengi, halanke wo badal jati theen. Fix: Wording sach hai, tareekhein nayi koshish ki hongi. **(Cycle 17 mein fix)**
- [x] 471. [UX][BUG] Masla: Analytics range mein aik record ho aur us se pehla range se bahar ho to growth par 'doosra record chahiye' ata tha, halanke pehla record tha. Fix: Growth range se pehlay record se bhi banti hai. **(Cycle 17 mein fix)**
- [x] 472. [UX][IMP] Masla: Bulk status mein reh gayi posts ki wajah hamesha 'date nahi' likhi ati thi, limit ya mustaqbil wali bhi. Fix: Asal wajah ginati ke saath ati hai. **(Cycle 17 mein fix)**
- [x] 473. [Flows][BUG] Masla: Account edit/add ke baad '@handle' aur 'handle' dono list mein hon to accounts sync duplicate keh kar poora ruk jata tha. Fix: Push se pehle duplicate aik ho jata hai, note mehfooz rehta hai. **(Cycle 17 mein fix)**
- [x] 474. [Backend][BUG] Masla: MCP list_posts/outreach mein aik jaisi date par tartib tay nahi thi, offset wali agli page par wahi record dobara aa sakta tha. Fix: Id tartib tay karta hai. **(Cycle 17 mein fix)**
- [x] 475. [Docs][IMP] Masla: Shell badalnay par cache purana v16 tha aur test ginati docs mein purani reh jati. Fix: Cache v17 hai, test ginati har zinda doc mein 206 hai. **(Cycle 17 mein fix)**
- [x] 476. [Copy][BUG] Masla: Website share link ko 'view-only' kehti thi aur saath comment/approve bhi, dono baatain takrati theen. Fix: Sach likha hai, client sirf wahi post dekhta hai aur comment/approve kar sakta hai. **(Cycle 17 mein fix)**

## Cycle 18 (Agent 18, 2026-12-12)
- [x] 477. [Security][BUG] Masla: Sirf invite hua banda (join kiye baghair) export mein us workspace aur us ke connections dekh leta tha. Fix: Export mein sirf active membership ati hai. **(Cycle 18 mein fix)**
- [x] 478. [Backend][IMP] Masla: Apni likhi team post export mein nahi ati thi kyun ke us ka user_id workspace owner ka tha. Fix: Author wali post bhi export mein hai. **(Cycle 18 mein fix)**
- [x] 479. [Backend][BUG] Masla: Khali handle walay do account ban jatay thay aur profile link account/handle ban kar connection se kabhi milta hi nahi tha. Fix: Khali duplicate bhi rukta hai, link wala account saaf mana hai. **(Cycle 18 mein fix)**
- [x] 480. [Backend][BUG] Masla: Anjaan platform wali variant aur 30 se zyada/lambi history save ho jati thi, pull par tool mein kat kar agla push asal data ura deta tha. Fix: Sirf asal platform variant, history 30 tak aur had mein hai. **(Cycle 18 mein fix)**
- [x] 481. [Backend][BUG] Masla: Share comment par emoji do character gina jata tha, 80 emoji wala naam aur 2000 emoji wala comment ruk jata tha. Fix: Yahan bhi grapheme ginati hai. **(Cycle 18 mein fix)**
- [x] 482. [Security][BUG] Masla: Provider verify par scopes na de to client ke likhay scopes connected account par lag jatay thay, aur pehchan na mile to handle pehchan ban jata tha. Fix: Scopes sirf provider se atay hain, handle pehchan nahi banta. **(Cycle 18 mein fix)**
- [x] 483. [Security][BUG] Masla: Kharab expiry wala account connected dikhta rehta tha aur refresh par be-had bara token save ho sakta tha. Fix: Kharab expiry reconnect mangti hai, refresh token par bhi 8192 wali had hai. **(Cycle 18 mein fix)**
- [x] 484. [Backend][BUG] Masla: BulkPublish scheduled/pending jawab de to post published/posted mani jati thi, halanke publish hui hi nahi thi. Fix: Scheduled/pending/queued/processing/draft published nahi mana jata. **(Cycle 18 mein fix)**
- [x] 485. [Backend][BUG] Masla: Publish idempotency pehchan mein post ki qism, timezone aur external account nahi tha, badli hui post purani pehchan par ruk sakti thi. Fix: Teeno pehchan mein hain. **(Cycle 18 mein fix)**
- [x] 486. [Backend][IMP] Masla: MCP list_accounts, list_connections aur list_team_members pehli poori list par atkay thay, agli cheezain dekhne ka rasta nahi tha. Fix: Teeno par limit/offset hai. **(Cycle 18 mein fix)**
- [x] 487. [Backend][BUG] Masla: MCP add_outreach par profile link brand/from ban jata tha, duplicate jaanch username se kabhi milti hi nahi thi. Fix: Link wala brand/from saaf mana hai. **(Cycle 18 mein fix)**
- [x] 488. [Flows][BUG] Masla: Import/pull mein object/bool wala caption "[object Object]"/"true" ban kar asal post ban jata tha. Fix: Sirf text (ya number) rehta hai, baqi khali hai. **(Cycle 18 mein fix)**
- [x] 489. [Flows][BUG] Masla: Mustaqbil ki outreach/inbox tareekh import mein reh kar poora sync gira deti thi, aur analytics tareekh device ghari par jaanchi jati thi Karachi par nahi. Fix: Mustaqbil tareekh aaj par ati hai, analytics jaanch Karachi par hai. **(Cycle 18 mein fix)**
- [x] 490. [UX][BUG] Masla: Tool ke kai khaanon mein emoji do character gina jata tha aur maxlength 280 emoji wali X shakl likhne hi nahi deta tha. Fix: Har jagah grapheme ginati hai, maxlength wali rok hati hai. **(Cycle 18 mein fix)**
- [x] 491. [UX][BUG] Masla: Dashboard, calendar, outreach aur analytics ki tartib barabar date/time par tay nahi thi, har render par badal sakti thi. Fix: Barabar par id/platform tartib tay karta hai. **(Cycle 18 mein fix)**
- [x] 492. [UX][IMP] Masla: Queue search recycle/result/history, outreach search status/tareekh, inbox search tareekh, analytics search source aur connect search provider/status/hint ko dhoondti hi nahi thi. Fix: Sab search mein atay hain. **(Cycle 18 mein fix)**
- [x] 493. [Backend][BUG] Masla: Media kind mein link ki jagah koi bhi text save ho jata tha, pull par tool usay drop karke aglay push mein server data ura deta tha. Fix: Media content asal http/https link lazmi hai. **(Cycle 18 mein fix)**
- [x] 494. [Backend][BUG] Masla: Mustaqbil ki tareekh wala inbox message save ho kar sab se naya ban jata tha aur asal naye message daba deta tha. Fix: Mustaqbil inbox tareekh saaf mana hai. **(Cycle 18 mein fix)**
- [x] 495. [Backend][BUG] Masla: Outreach status_date aur status_dates alag tareekh keh sakte thay, due hisaab aik aur list doosri tareekh dikhati thi. Fix: Dono ka milna lazmi hai. **(Cycle 18 mein fix)**
- [x] 496. [Security][BUG] Masla: Admin demote ho kar editor/viewer ban jaye to us ke connect kiye account aur share link chaltay rehtay thay. Fix: Admin se neeche janay par connection band, viewer banay par share link band. **(Cycle 18 mein fix)**
- [x] 497. [Backend][BUG] Masla: Workspace delete honay par team post draft ban jati thi lekin us ki publish queue/retry wali row personal queue mein pari rehti thi. Fix: Queue row workspace ke saath jati hai. **(Cycle 18 mein fix)**
- [x] 498. [Backend][BUG] Masla: .env mein quote wali value ke baad comment ho to quote utarta hi nahi tha, aur chhoti harf wali key parhi hi nahi jati thi. Fix: Dono theek parhay jatay hain. **(Cycle 18 mein fix)**
- [x] 499. [Backend][BUG] Masla: Analytics record tareekh baghair ban jata tha aur latest/growth ka hisaab kharab karta tha. Fix: Tareekh na bhejo to aaj (Karachi) khud lagti hai. **(Cycle 18 mein fix)**
- [x] 500. [Docs][IMP] Masla: Shell badalnay par cache purana v17 tha aur test ginati docs mein purani reh jati. Fix: Cache v18 hai, test ginati har zinda doc mein 213 hai. **(Cycle 18 mein fix)**

## Cycle 19 (Agent 19, 2026-12-12)
- [x] 501. [Backend][BUG] Masla: Sirf space wali variant ready post ko platform limit se bacha leti thi, scheduler asal lamba caption bhejta tha, copy/bulk bhi khali shakl letay thay. Fix: Khali variant par asal caption hi gina/copy hota hai, backend, MCP aur tool teeno par. **(Cycle 19 mein fix)**
- [x] 502. [Security][BUG] Masla: BulkPublish cancelled, in-progress, not-published ya partially-failed jawab de to post published mani jati thi, andar wali haalat parhi hi nahi jati thi, aur password wala provider link detail mein save ho jata tha. Fix: Ye haalatain published nahi hain, andar wali haalat bhi parhi jati hai, password wala link nahi rehta. **(Cycle 19 mein fix)**
- [x] 503. [Backend][BUG] Masla: Wahi handle '@same' aur 'same' do alag provider pehchanon par connected ho to scheduler pehli row andazay se chun leta tha, post ghalat account par ja sakti thi. Fix: Alag pehchan hon to copy-paste mein rukti hai, aik disconnect karna parta hai. **(Cycle 19 mein fix)**
- [x] 504. [Backend][BUG] Masla: Analytics refresh par saaray record skip ho jayen tab bhi jawab live:true ata tha, aur number baghair record puranay number ka source 'api' bana deta tha. Fix: Live sirf asal save par hai, number baghair record skip hota hai. **(Cycle 19 mein fix)**
- [x] 505. [Backend][IMP] Masla: API search history/variants/status/note waghera ko dhoondti nahi thi, aur posts/library/bio list manual tartib ki jagah id par ati thi. Fix: Search saaray asal khaanon par hai, tartib manual sort par hai. **(Cycle 19 mein fix)**
- [x] 506. [Security][BUG] Masla: Ready team post doosray workspace mein le jane, ya editor ke result/history badalnay par purani approval nayi baat par lag jati thi. Fix: Workspace, history ya result badlay to post dobara review mein jati hai. **(Cycle 19 mein fix)**
- [x] 507. [Backend][BUG] Masla: Ready post posted hotay hi approved_by saaf ho jata tha, approve kis ne kiya tha ye record hi kho jata tha. Fix: Posted par approver rehta hai, draft/review par saaf hota hai, API aur MCP dono par. **(Cycle 19 mein fix)**
- [x] 508. [Flows][BUG] Masla: Sync mein field na aye to server par purani value (delete kiya comment/note) zinda rehti thi, aur sync_version commit ke baad badhta tha, beech mein girne par doosra device puranay base par naya data ura sakta tha. Fix: Na aya field khali/default lagta hai, version usi transaction mein badhta hai. **(Cycle 19 mein fix)**
- [x] 509. [Security][BUG] Masla: Pehle se ready post par share approve karne par approved_by lagta hi nahi tha, aur changes ka asar hua ya nahi jawab mein tha hi nahi. Fix: Approve ka record lagta hai, changes_applied sach batata hai. **(Cycle 19 mein fix)**
- [x] 510. [Backend][BUG] Masla: Analytics summary/CSV par typo wala filter (day=7) chup chaap ignore ho kar poori list de deta tha. Fix: Anjaan filter saaf 400 hai. **(Cycle 19 mein fix)**
- [x] 511. [Security][BUG] Masla: Env wala connect link javascript:, http ya password wala ho to waisa hi frontend ko chala jata tha. Fix: Sirf https/localhost baghair password wala link jata hai, warna asal provider page lagta hai. **(Cycle 19 mein fix)**
- [x] 512. [Security][BUG] Masla: Provider verify ok:true ke saath status disconnected de, ya refresh status failed ke saath token de, tab bhi account connected lag jata tha. Fix: Dono jagah haalat parhi jati hai, disconnected/failed par connected nahi lagta. **(Cycle 19 mein fix)**
- [x] 513. [Backend][BUG] Masla: Verify walay rastay par client apni likhi expiry (saal 2999) laga sakta tha, sirf refresh token ya space wala access token bhi connected laga deta tha. Fix: Expiry provider se ati hai, refresh akela mana hai, khali token save nahi hota. **(Cycle 19 mein fix)**
- [x] 514. [Backend][BUG] Masla: MCP list_accounts/list_connections kharab expiry walay account ko connected dikhatay thay, aur barabar naam par tartib tay nahi thi. Fix: Kharab expiry connected nahi hai, tartib id par tay hai. **(Cycle 19 mein fix)**
- [x] 515. [Backend][IMP] Masla: MCP list_workspaces aur analytics_summary pehli poori list par atkay thay, agli cheezain dekhne ka rasta nahi tha. Fix: Dono par limit/offset hai. **(Cycle 19 mein fix)**
- [x] 516. [Flows][BUG] Masla: API se bani har post ka sort_order 0 rehta tha, manual tartib mein saari posts aik jagah ghul jati theen. Fix: API wali post bhi line ke akhir mein lagti hai. **(Cycle 19 mein fix)**
- [x] 517. [Security][BUG] Masla: ALLOW_REGISTRATION=false, no ya off likhne par bhi register khula rehta tha, sirf 0 band karta tha. Fix: Chaaron values register band karti hain. **(Cycle 19 mein fix)**
- [x] 518. [UX][BUG] Masla: Dashboard ki agli posts, overdue nishaan, queue date tartib aur calendar post ke timezone ko dekhtay hi nahi thay, New York wali post ghalat waqt par due lagti thi. Fix: Tartib aur overdue asal waqt (post ke timezone) par hai. **(Cycle 19 mein fix)**
- [x] 519. [UX][BUG] Masla: Filter lagi queue mein upar/neeche ya drag karne par post chhupi hui post se jagah badal leti thi, move dikhta hi nahi tha. Fix: Move sirf dikhne wali posts mein hota hai, chhupi posts ki jagah waisi rehti hai. **(Cycle 19 mein fix)**
- [x] 520. [Flows][BUG] Masla: Import mein anjaan platform wali post Instagram ban jati thi, khali post reh jati thi, profile link wala account sync gira deta tha, aur '@Pixel'/'pixel' connected ginati mein do account gintay thay. Fix: Anjaan/khali post drop hoti hai, link wala account saaf hota hai, connected handle milan @ aur baray chhotay harf ke baghair hai. **(Cycle 19 mein fix)**
- [x] 521. [Flows][BUG] Masla: Outreach ki date aur status_dates.sent alag tareekh keh sakte thay, due hisaab aik aur list doosri tareekh dikhati thi, aur from_account profile link ban sakta tha. Fix: Backend par dono ka milna lazmi hai, link wala from mana hai, tool mein date sent wali lagti hai. **(Cycle 19 mein fix)**
- [x] 522. [Backend][BUG] Masla: Scheduler pehli 500 ready rows par ruk jata tha, wo mustaqbil-timezone wali hon to peeche wali due post kabhi publish line mein ati hi nahi thi. Fix: Rows hisso mein aagay parhi jati hain jab tak 50 due na mil jayen. **(Cycle 19 mein fix)**
- [x] 523. [Docs][IMP] Masla: Shell badalnay par cache purana v18 tha aur test ginati docs mein purani reh jati. Fix: Cache v19 hai, test ginati har zinda doc mein 222 hai. **(Cycle 19 mein fix)**
- [x] 524. [Backend][BUG] Masla: Analytics record tareekh baghair Idempotency-Key ke saath bhejo to aglay din wahi retry alag data keh kar 409 de deti thi, kyun ke aaj ki tareekh fingerprint mein thi. Fix: Khud lagi tareekh fingerprint se bahar hai, retry wahi record deti hai. **(Cycle 19 mein fix)**

## Cycle 20 (Agent 20, 2026-12-12)
- [x] 525. [Flows][BUG] Masla: Share links list backend se nested post mein ati thi, tool seedha platform/text parhta tha is liye list mein post ghayab lagti thi, aur revoke ghalat rastay par jata tha jo tha hi nahi. Fix: Tool nested post parhta hai, revoke asal DELETE /api/share/:id par jata hai. **(Cycle 20 mein fix)**
- [x] 526. [Backend][BUG] Masla: Publish chaltay hue post edit ho jaye to nayi shakl ready rehti thi lekin published queue row ka waqt edit se aagay honay ki wajah se wo dobara due kabhi hoti hi nahi thi. Fix: Nayi shakl ko chhoo kar updated_at aagay kiya jata hai, wo dobara due hoti hai. **(Cycle 20 mein fix)**
- [x] 527. [Security][BUG] Masla: BulkPublish jawab ke andar wali shakl (structuredContent ya content JSON) mein ok:false/error ho tab bhi post published mani jati thi, aur text mein aya password wala link detail mein save ho jata tha. Fix: Andar ki nakami bhi parhi jati hai, text wala link jaanch kar lagta hai. **(Cycle 20 mein fix)**
- [x] 528. [Security][BUG] Masla: Connect state ki expiry ghayab (purani row) ho to wo state hamesha chalta rehta tha, 30 minute wali had lagti hi nahi thi. Fix: Expiry na ho to complete mana hai, dobara shuru karna parta hai. **(Cycle 20 mein fix)**
- [x] 529. [Backend][BUG] Masla: Refresh par provider token_expires_at bheje to wo parha hi nahi jata tha, purani guzri expiry par account reconnect mangta rehta tha. Fix: Provider ki expiry lagti hai. **(Cycle 20 mein fix)**
- [x] 530. [Security][BUG] Masla: Reset-password CLI terminal par byte byte parh kar har byte ko harf samajhta tha, Urdu/emoji password bigar jata tha aur backspace aadha harf kat-ta tha. Fix: Bytes jama karke UTF-8 banta hai, backspace poora harf hatata hai. **(Cycle 20 mein fix)**
- [x] 531. [Security][IMP] Masla: Rotate-keys mein wahi key hex aur base64 mein alag likhi ho to alag key samajh kar jhoota rotate chal jata tha. Fix: Asal key bytes mila kar dekhe jatay hain. **(Cycle 20 mein fix)**
- [x] 532. [Backend][BUG] Masla: MCP list_accounts/list_connections mein guzri expiry par connected 0 ata tha lekin status phir bhi connected likha ata tha, parhne wala ulajhta tha. Fix: Status bhi reconnect_needed ata hai. **(Cycle 20 mein fix)**
- [x] 533. [UX][BUG] Masla: Best time aur queue slot hamesha Karachi ghari par aaj/kal gintay thay, post ka timezone New York ho tab bhi. Fix: Dono post ke chunay hue timezone par gintay hain. **(Cycle 20 mein fix)**
- [x] 534. [Flows][BUG] Masla: Posted post ki date na ho to device ki aaj lagti thi, post ke timezone ki aaj nahi. Fix: Date post ke timezone ki aaj lagti hai. **(Cycle 20 mein fix)**
- [x] 535. [Flows][BUG] Masla: CSV import mein anjaan platform wali variant aur profile-link wala account/from chup chaap aa jatay thay, phir sync girta tha. Fix: Aisi line skip hoti hai. **(Cycle 20 mein fix)**
- [x] 536. [UX][BUG] Masla: UTM mein medium/campaign par cancel dabao to bhi UTM lag jata tha, aur campaign khali chorne par purana campaign link mein rehta tha. Fix: Cancel matlab cancel, khali campaign purana hata deta hai. **(Cycle 20 mein fix)**
- [x] 537. [UX][BUG] Masla: Sab platforms copy mein sirf space wali X/LinkedIn variant asal caption ki jagah khali shakl copy karti thi. Fix: Khali variant par asal caption copy hota hai. **(Cycle 20 mein fix)**
- [x] 538. [Backend][BUG] Masla: Sync mein '@Pixel'/'pixel' account ya set ke naam ke baray chhotay harf se wahi record nayi row ban jata tha, purani id/history kho jati thi. Fix: Natural key milan @ aur harf ke baghair hai. **(Cycle 20 mein fix)**
- [x] 539. [Security][BUG] Masla: Editor posted team post ko wapis draft kar sakta tha, API aur MCP dono par, publish ho chuki post ka record ulajh jata tha. Fix: Posted wapis lana sirf admin/owner karega. **(Cycle 20 mein fix)**
- [x] 540. [Flows][BUG] Masla: Team post ka result server jata tha lekin history nahi, aur browser save fail ho to local purana number wapis lag jata tha jabke server badal chuka tha. Fix: History bhi server jati hai, team post par local sach server wala rehta hai. **(Cycle 20 mein fix)**
- [x] 541. [Flows][BUG] Masla: Team post server se delete honay ke baad browser save fail ho to post local list mein wapis aa jati thi, ghayab post dikhti rehti thi. Fix: Server se gayi post local wapis nahi ati. **(Cycle 20 mein fix)**
- [x] 542. [Backend][IMP] Masla: Share links list saari rows memory mein la kar page kat-ti thi. Fix: Ginati aur page SQL se atay hain. **(Cycle 20 mein fix)**
- [x] 543. [Backend][BUG] Masla: Scheduler guard '@@handle' ko post ke account se milata hi nahi tha, aur BULKPUBLISH_OWNER_USER_ID mein '0x1' jaisi value Number() se doosra owner ban sakti thi. Fix: Handle milan saaray @ ke baghair hai, owner id sirf asal number hai. **(Cycle 20 mein fix)**
- [x] 544. [Backend][BUG] Masla: Connect start par platform ka chhota naam/alias aur provider ke aas paas space mana thay, jabke posts API dono leti thi. Fix: Alias asal platform banta hai, provider trim hota hai. **(Cycle 20 mein fix)**
- [x] 545. [Security][BUG] Masla: Register/invite par 'a@b..com' aur '.a@example.com' jaisi kharab email account ban jati thi, phir verify/reset kabhi pahuncha hi nahi. Fix: Email ki shakl sakht jaanchi jati hai. **(Cycle 20 mein fix)**
- [x] 546. [Backend][BUG] Masla: .env mein "abc"junk jaisi value quote samait secret ban jati thi, server ghalat key par chalta tha. Fix: Sirf asal quoted hisa lagta hai. **(Cycle 20 mein fix)**
- [x] 547. [UX][IMP] Masla: Bulk se bani post mein post_type, timezone, history, variants aur result walay khaanay hotay hi nahi thay, baqi posts se shakl alag thi. Fix: Bulk post bhi poori shakl mein banti hai, timezone composer wala lagta hai. **(Cycle 20 mein fix)**
- [x] 548. [Docs][IMP] Masla: Shell badalnay par cache purana v19 tha, SECURITY.md cache v2 kehta tha aur test ginati docs mein purani reh jati. Fix: Cache v20 hai, SECURITY aur har zinda doc mein test ginati 231 hai. **(Cycle 20 mein fix)**

## Cycle 21 (Agent 21, 2026-12-12)
- [x] 549. [Security][BUG] Masla: Register/invite par 'a@-b.com', 'a@b-.com' aur 'a@b_c.com' jaisi kharab domain wali email chal jati thi, MCP bootstrap email jaanch aur bhi dheeli thi aur user/workspace aik saath nahi bantay thay. Fix: Teeno jagah sakht email shakl hai, MCP user aur personal workspace aik hi transaction mein bantay hain. **(Cycle 21 mein fix)**
- [x] 550. [Security][BUG] Masla: Purani invite row mein expiry hi na ho to invite token hamesha chalta rehta tha, 7 din wali had lagti hi nahi thi. Fix: Expiry na ho to invite mana hai, naya invite lazmi hai. **(Cycle 21 mein fix)**
- [x] 551. [Backend][BUG] Masla: 'googlebusiness' alias sirf posts API par chalta tha, tool/connect/MCP par mana tha, aur provider verify 'facebook' alias ya '@@handle' bheje to asal account bhi confirm nahi hota tha. Fix: Alias har jagah aik jaisa hai, provider platform/handle milan alias aur saaray @ ke baghair hai. **(Cycle 21 mein fix)**
- [x] 552. [Backend][BUG] Masla: Refresh par expires_in string/true bhi Number() se expiry ban jata tha, aur kharab token_expires_at chup chaap purani expiry par chor deta tha, verify par bhi kharab expiry ghayab ho jati thi. Fix: expires_in sirf asal number hai, kharab expiry par connected/refresh nahi lagta. **(Cycle 21 mein fix)**
- [x] 553. [Backend][BUG] Masla: Provider sirf tareekh wali expiry (2026-12-20) bheje to wo '2026-12-20Z' ban kar kharab ho jati thi aur account be-wajah reconnect mangta tha. Fix: Date-only expiry connect, scheduler aur MCP teeno par asal waqt mani jati hai. **(Cycle 21 mein fix)**
- [x] 554. [Security][BUG] Masla: BulkPublish awaiting_review, blocked, rate_limited ya needs_approval jaisi anjaan haalat bheje to post published mani jati thi. Fix: Haalat ayi ho to sirf pehchani hui kamyabi wali haalat published hai. **(Cycle 21 mein fix)**
- [x] 555. [Backend][BUG] Masla: Team post ka sort_order bananay walay ki personal posts se gina jata tha, API, MCP aur scheduler recycle teeno par, is liye team post shared line ke beech mein ghus jati thi. Fix: Team post ki tartib workspace ki line se, personal post ki personal line se gini jati hai. **(Cycle 21 mein fix)**
- [x] 556. [Backend][BUG] Masla: Sync mein inbox sender '@Brand' se 'brand' ho jaye to wahi message nayi row ban jata tha aur purani id/history kho jati thi. Fix: Inbox natural key sender ke @ aur baray chhotay harf ke baghair hai. **(Cycle 21 mein fix)**
- [x] 557. [Security][BUG] Masla: Login par server ki tasdeeq hoti thi lekin reset token, verify token aur forgot-password email baghair tasdeeq usi backend address ko chalay jatay thay. Fix: Teeno se pehle wohi host tasdeeq hoti hai jo login par hai. **(Cycle 21 mein fix)**
- [x] 558. [Flows][BUG] Masla: Tool aur MCP mein '@@pixel' aur '@pixel' alag account gintay thay, scheduler wala fix yahan nahi tha. Fix: Handle milan har jagah saaray @ ke baghair hai. **(Cycle 21 mein fix)**
- [x] 559. [UX][IMP] Masla: Calendar, share list, publish queue aur command palette caption ko JS length se kaat-tay thay, emoji aadha kat jata tha aur '…' ghalat lagta tha. Fix: Ye preview grapheme hisaab se kat-ti hain. **(Cycle 21 mein fix)**
- [x] 560. [Flows][BUG] Masla: LinkedIn variant sirf LinkedIn Profile par lagti thi, LinkedIn Page par lamba caption ruk jata tha aur preview/copy bhi variant nahi letay thay. Fix: Variant Profile aur Page dono par lagti, save, preview aur copy hoti hai. **(Cycle 21 mein fix)**
- [x] 561. [Flows][BUG] Masla: Outreach status peeche karke 'sent' par lanay se asal DM tareekh aaj ki ho jati thi, aur DM tareekh follow-up se aagay bhi ja sakti thi. Fix: Peeche status theek karne par asal tareekhein rehti hain, DM tareekh baad wali tareekh se aagay mana hai. **(Cycle 21 mein fix)**
- [x] 562. [Flows][BUG] Masla: Analytics Karachi tareekh par tha lekin outreach, inbox aur analytics add/range device ki tareekh par thay, device aagay ho to aaj ka record mustaqbil ban kar sync/reload par gir jata tha. Fix: Teeno Karachi tareekh par hain, jaisay backend maanta hai. **(Cycle 21 mein fix)**
- [x] 563. [UX][BUG] Masla: Connected ginati kul accounts se zyada dikh sakti thi, maslan 30/22, kyun ke extra connected account kul mein ginay hi nahi jatay thay. Fix: Kul ginati connected accounts ko bhi shamil karke dikhti hai, upar wala number neeche walay se zyada nahi hota. **(Cycle 21 mein fix)**
- [x] 564. [Flows][BUG] Masla: Bulk posted karne par date device ki aaj lagti thi, post ke timezone ki nahi, aik post wala fix bulk par nahi tha. Fix: Bulk posted date bhi post ke timezone ki aaj hai. **(Cycle 21 mein fix)**
- [x] 565. [UX][BUG] Masla: Share link aaj pehle expire ho chuka ho tab bhi list 'Chal raha hai' kehti thi, kyun ke sirf tareekh milayi jati thi. Fix: Expiry asal waqt se milayi jati hai. **(Cycle 21 mein fix)**
- [x] 566. [UX][IMP] Masla: Sab platforms copy mein 'caption katega' wali warning asal caption par thi, X/LinkedIn variant chhoti ho tab bhi warning ati thi. Fix: Warning chuni hui variant par hai. **(Cycle 21 mein fix)**
- [x] 567. [Security][BUG] Masla: Mastodon handle mein instance ki jagah path wala hissa likh dein to 'Kholo' link ajeeb rastay par chala jata tha. Fix: Instance sirf asal hostname ho tabhi link banta hai. **(Cycle 21 mein fix)**
- [x] 568. [Flows][BUG] Masla: Email baray harfon mein likh kar login karo to local data ka malik alag account lagta tha, halanke backend email chhotay harfon mein rakhta hai. Fix: Tool email hamesha chhotay harfon mein rakhta hai. **(Cycle 21 mein fix)**
- [x] 569. [UX][BUG] Masla: Queue slot kal ki tareekh device ki ghari se ginta tha, post ka timezone doosra ho to kal ghalat din ban jata tha. Fix: Kal bhi post ke timezone ki tareekh se gina jata hai. **(Cycle 21 mein fix)**
- [x] 570. [Security][BUG] Masla: Website ka try-composer caption URL query mein tool ko bhejta tha, wo browser history aur server log mein reh jata tha, halanke page kehta tha kuch server ko nahi jata. Fix: Caption wahi browser ki session storage se jata hai, URL mein nahi. **(Cycle 21 mein fix)**
- [x] 571. [Flows][BUG] Masla: Account handle edit karne par connected nishaan puranay handle par atka rehta tha, naya handle disconnected lagta tha. Fix: Nishaan naye handle par jata hai, save fail ho to purana haal wapis ata hai. **(Cycle 21 mein fix)**
- [x] 572. [Docs][IMP] Masla: Shell badalnay par cache purana v20 tha aur test ginati docs mein purani reh jati. Fix: Cache v21 hai, SECURITY aur har zinda doc mein test ginati 239 hai. **(Cycle 21 mein fix)**

## Cycle 22 (Agent 22, 2026-12-12)
- [x] 573. [Flows][BUG] Masla: 500 se lamba media ya bio link composer/import mein lag jata tha, phir poora sync server par gir jata tha. Fix: Composer yahin rokta hai, import/sanitize lamba link nahi rakhta, CSV line skip hoti hai. **(Cycle 22 mein fix)**
- [x] 574. [Backend][BUG] Masla: SQLite lower() sirf ASCII hai, '@ÄBC' aur 'äbc' alag account/brand/analytics series ban jatay thay. Fix: Milan omni_norm se hai, JS wala Unicode hisaab har jagah aik hai. **(Cycle 22 mein fix)**
- [x] 575. [Flows][BUG] Masla: DST gap wala waqt (New York 02:30 jo us din hai hi nahi) ghanta peeche ya aagay ja girta tha, shehar ke hisaab se alag. Fix: Agla asal waqt lagta hai, dohra waqt pehli dafa wala hai, tool aur scheduler dono par. **(Cycle 22 mein fix)**
- [x] 576. [Flows][BUG] Masla: Posted post baghair date ke reh jati thi API, MCP aur team tool teeno par, pull par local date bhi ur jati thi. Fix: Date post ke timezone ki aaj lagti hai har rastay par. **(Cycle 22 mein fix)**
- [x] 577. [Security][BUG] Masla: Provider verify par expires_in string ya kharab scopes chup chaap ghayab ho jatay thay aur account connected lag jata tha. Fix: Dono kharab hon to connected nahi lagta, saaf wajah ati hai. **(Cycle 22 mein fix)**
- [x] 578. [Security][BUG] Masla: MCP par editor ready team post ka result badal deta tha aur purani approval naye number par lag jati thi, API wala usool yahan nahi tha. Fix: Result badlay to post dobara review mein jati hai. **(Cycle 22 mein fix)**
- [x] 579. [Flows][BUG] Masla: CSV outreach ki tareekh device ki ghari par thi aur brand/note ki had UTF-16 par thi, Karachi wala hisaab yahan reh gaya tha. Fix: Tareekh Karachi par hai, had grapheme par hai. **(Cycle 22 mein fix)**
- [x] 580. [UX][BUG] Masla: Queue, share list aur MCP preview caption ko substr/slice se kaat-tay thay, emoji aadha kat jata tha. Fix: Ye preview grapheme hisaab se kat-ti hain. **(Cycle 22 mein fix)**
- [x] 581. [Flows][BUG] Masla: LinkedIn Page post par sirf Profile variant ho to tool preview wahi dikhata tha lekin backend ready rok deta tha aur scheduler lamba caption bhejta tha. Fix: Variant Profile aur Page dono par har jagah chalti hai. **(Cycle 22 mein fix)**
- [x] 582. [Performance][IMP] Masla: Due posts wali API saari due rows memory mein la kar page kaat-ti thi. Fix: Rows hisso mein parhi jati hain, sirf manga page aur kul ginati rehti hai. **(Cycle 22 mein fix)**
- [x] 583. [Backend][BUG] Masla: Sync mein aik jaisi natural pehchan wali do posts ki tartib badal jaye to comment wali tafseel id se id par badal jati thi. Fix: Pehle bilkul wahi shakl wali row milti hai, purani rows id tartib mein hain. **(Cycle 22 mein fix)**
- [x] 584. [Backend][BUG] Masla: Sync mein library ka wahi set ya bio ka wahi link do dafa aye to pull par tool aik ura deta tha aur agla push server wala bhi ura deta tha. Fix: Duplicate set/link sync mein saaf mana hai. **(Cycle 22 mein fix)**
- [x] 585. [Security][BUG] Masla: Password UTF-16 length se gina jata tha, 4 emoji 8 characters ban jatay thay. Fix: Password grapheme mein gina jata hai, tool aur backend dono par. **(Cycle 22 mein fix)**
- [x] 586. [Security][BUG] Masla: Forgot-password par object ya be-had lambi email lookup mein chali jati thi. Fix: Aisi email par lookup nahi hota, jawab phir bhi wahi aam wala hai. **(Cycle 22 mein fix)**
- [x] 587. [Performance][IMP] Masla: Analytics CSV saari rows memory mein la kar banti thi. Fix: Rows aik aik karke parhi jati hain. **(Cycle 22 mein fix)**
- [x] 588. [Flows][BUG] Masla: Recycle copy ki tareekh device ki aaj se gini jati thi, post ke timezone se nahi. Fix: Copy ki tareekh post ke timezone ki aaj se hai. **(Cycle 22 mein fix)**
- [x] 589. [UX][BUG] Masla: Bulk mein guzri date ki warning device ki ghari par thi, composer ka timezone doosra ho tab bhi. Fix: Warning composer ke timezone ki aaj par hai. **(Cycle 22 mein fix)**
- [x] 590. [UX][BUG] Masla: Calendar guzri date ki warning aur drag par ready karna device ki ghari par tha. Fix: Dono post/composer ke timezone par hain. **(Cycle 22 mein fix)**
- [x] 591. [UX][BUG] Masla: Queue mein Aaj/Kal device ki ghari se lagta tha, New York wali post par ghalat din dikhta tha. Fix: Aaj/Kal post ke timezone se hai. **(Cycle 22 mein fix)**
- [x] 592. [UX][BUG] Masla: Website ka lamba first comment ya media link tool mein chup chaap kat kar ya ghayab ho kar jata tha. Fix: Website yahin saaf rokta hai, tool grapheme par kaat-ta hai. **(Cycle 22 mein fix)**
- [x] 593. [SEO][IMP] Masla: Help page ke OG tags adhooray thay, site name, locale aur image alt/size nahi tha. Fix: Help ke OG tags baqi pages jaisay mukammal hain. **(Cycle 22 mein fix)**
- [x] 594. [Backend][BUG] Masla: Connect handle aur workspace naam ki had UTF-16 par thi, emoji do character gina jata tha. Fix: Had grapheme par hai, baqi API jaisa hisaab. **(Cycle 22 mein fix)**
- [x] 595. [Performance][IMP] Masla: Connections aur members list be-had ati thi, total bhi nahi tha. Fix: Dono par limit/offset aur total hai. **(Cycle 22 mein fix)**
- [x] 596. [Docs][IMP] Masla: Shell badalnay par cache purana v21 tha aur test ginati docs mein purani reh jati. Fix: Cache v22 hai, SECURITY aur har zinda doc mein test ginati 247 hai. **(Cycle 22 mein fix)**

## Cycle 23 (Agent 23, 2026-12-12)
- [x] 597. [Security][BUG] Masla: Email ki kul had thi lekin local hisa 64 aur domain ka har tukra 63 se bara bhi ban jata tha, aisi email aagay chalti hi nahi thi. Fix: Register, invite aur MCP bootstrap teeno par asal haden hain. **(Cycle 23 mein fix)**
- [x] 598. [Backend][BUG] Masla: Register par naam UTF-16 se gina jata tha, emoji wala naam had se pehle ruk jata tha. Fix: Naam grapheme mein gina jata hai. **(Cycle 23 mein fix)**
- [x] 599. [Security][BUG] Masla: Authorization mein Bearer ke baghair khali token bhi login khol deta tha. Fix: Sirf asal "Bearer <token>" shakl chalti hai. **(Cycle 23 mein fix)**
- [x] 600. [Backend][BUG] Masla: CORS_ORIGINS mein path ya baray harf wala host likh dein to origin kabhi match nahi hota tha aur browser chup chaap rok deta tha. Fix: Har value asal origin mein badal kar milayi jati hai, kharab/wildcard nahi chalti. **(Cycle 23 mein fix)**
- [x] 601. [Security][BUG] Masla: Password reset/change ke baad purana email verify token zinda rehta tha. Fix: Reset, change aur CLI reset teeno verify token band karte hain. **(Cycle 23 mein fix)**
- [x] 602. [Backend][BUG] Masla: Connections, members, audit aur workspaces list par anjaan query chup chaap ignore hoti thi, typo wala filter poori list de deta tha. Fix: Anjaan query par saaf 400 ata hai. **(Cycle 23 mein fix)**
- [x] 603. [Performance][IMP] Masla: Workspaces list be-had ati thi aur total bhi nahi tha. Fix: Limit/offset aur total hai, purani workspaces shakl waisi hi hai. **(Cycle 23 mein fix)**
- [x] 604. [Security][BUG] Masla: Invite/member role list mein bhejein to wo text ban kar chal jata tha. Fix: Role asal text ho tabhi chalta hai. **(Cycle 23 mein fix)**
- [x] 605. [Security][BUG] Masla: Provider verify/refresh par anjaan haalat (awaiting_review, blocked) bhi connected/refreshed lag jati thi. Fix: Haalat ayi ho to sirf pehchani kamyabi wali haalat chalti hai, haalat na ho to purani ok shakl waisi hi hai. **(Cycle 23 mein fix)**
- [x] 606. [Backend][BUG] Masla: Provider pehchan adhoora/scientific number ban sakti thi, handle khud pehchan ban kar save ho jata tha aur scopes duplicate/kachray ke saath rehte thay. Fix: Pehchan saaf hai, handle pehchan nahi banta, scopes duplicate baghair hain, tool handle bhejta hi nahi. **(Cycle 23 mein fix)**
- [x] 607. [Backend][BUG] Masla: Audit, scheduler aur share detail UTF-16 se kat-tay thay, emoji aadha kat jata tha. Fix: Katayi grapheme par hai. **(Cycle 23 mein fix)**
- [x] 608. [Backend][BUG] Masla: Purani kharab date/time wali ready row poora due round gira sakti thi. Fix: Aisi row due nahi mani jati, baqi posts chalti rehti hain. **(Cycle 23 mein fix)**
- [x] 609. [Backend][BUG] Masla: BULKPUBLISH_TIMEOUT_MS hex/scientific shakl mein bhi number ban jata tha. Fix: Sirf saaf decimal number chalta hai, warna 15000ms hai. **(Cycle 23 mein fix)**
- [x] 610. [Performance][IMP] Masla: MCP list_accounts saari rows memory mein la kar page kaat-ta tha. Fix: Page SQL se ata hai, tartib aur Unicode duplicate hisaab waisa hi hai. **(Cycle 23 mein fix)**
- [x] 611. [Backend][BUG] Masla: MCP envelope mein jsonrpc/id/method/params/arguments ki kharab shakl chup chaap aam jawab ban jati thi. Fix: Kharab shakl par saaf JSON-RPC error hai, notification ka jawab ab bhi nahi jata. **(Cycle 23 mein fix)**
- [x] 612. [Flows][BUG] Masla: Library media link 500 se lamba sanitize mein reh jata tha, notes ki lambi key kat kar doosri se takra jati thi aur link wala connected handle ginati phula deta tha. Fix: Media link had mein hai, notes key nahi takrati, connected handle grapheme par aur link baghair hai. **(Cycle 23 mein fix)**
- [x] 613. [Flows][BUG] Masla: Import mein true/hex/scientific number ban jatay thay aur kisi aur site ke raste mein instagram.com likha ho to wahan se brand handle nikal ata tha. Fix: Number saaf decimal ho, handle sirf asal Instagram host se nikalta hai. **(Cycle 23 mein fix)**
- [x] 614. [UX][BUG] Masla: History, nav anay wali ginati, calendar aaj aur dashboard tareekh device ki ghari par thay. Fix: History/calendar/dashboard Karachi par hain, anay wali ginati asal due waqt par hai. **(Cycle 23 mein fix)**
- [x] 615. [UX][BUG] Masla: Queue mein aik hi din wali posts timezone ki wajah se kat kar do dafa header banati theen aur @ wala account search nahi milta tha. Fix: Har din aik group hai, search @ ke saath ya baghair milta hai. **(Cycle 23 mein fix)**
- [x] 616. [Flows][BUG] Masla: Save fail ho to tmp/marker peeche reh jata tha aur reload par wo data lag jata tha jis ka save fail bataya gaya tha. Fix: Fail par purana data wapis lagta hai aur tmp/marker saaf hota hai, wapis lagana fail ho tabhi recovery rehti hai. **(Cycle 23 mein fix)**
- [x] 617. [Flows][BUG] Masla: Composer kharab/bari data photo le leta tha jo reload par ur jati thi, aur edit mein LinkedIn Profile/Page ki alag shaklain aik ho jati theen. Fix: Data media shakl/had mein ho, field na badla ho to dono alag shaklain rehti hain. **(Cycle 23 mein fix)**
- [x] 618. [UX][BUG] Masla: Composer ginati asal caption par thi variant chhoti honay par bhi limit warning ati thi, aur pehle comment ki had har platform par 2,200 likhi ati thi. Fix: Ginati asal jane wali shakl par hai, comment had platform wali hai. **(Cycle 23 mein fix)**
- [x] 619. [Flows][BUG] Masla: Purani post posted karo to recycle copy purani date se gin kar guzray din mein ban jati thi. Fix: Copy aaj se, post ke timezone par banti hai, har rastay par. **(Cycle 23 mein fix)**
- [x] 620. [UX][BUG] Masla: Share jawab load fail ho jayen tab bhi seen ginati aagay barh jati thi aur naya client jawab ghayab ho jata tha. Fix: Seen sirf jawab asal load honay par lagta hai. **(Cycle 23 mein fix)**
- [x] 621. [Flows][BUG] Masla: Sync placeholder account server bhej deta tha, pull par note @/harf ki wajah se match nahi hota tha, library sort had se bahar ja sakta tha aur bara hisa aadha sync gira deta tha. Fix: Placeholder nahi jata, note milan saaf hai, sort had mein hai, bara hisa pehle saaf rukta hai. **(Cycle 23 mein fix)**
- [x] 622. [Flows][BUG] Masla: Team posts sirf pehli 5,000 server posts se milti theen, us ke baad wali local mein ati hi nahi theen. Fix: Saari pages parhi jati hain. **(Cycle 23 mein fix)**
- [x] 623. [Flows][BUG] Masla: CSV draft lambi post aur variant wali ready post bhi skip ho jati thi, recycle ajeeb shakl mein chal jata tha aur account had UTF-16 par thi. Fix: Draft/review lambi chalti hai, ready/posted asal shakl par hai, recycle saaf number aur account grapheme par hai. **(Cycle 23 mein fix)**
- [x] 624. [UX][BUG] Masla: Queue slot har post ko bhara waqt manta tha aur kal saaray waqt bharay hon to bhara waqt chup chaap lag jata tha. Fix: Waqt isi platform/account/timezone par hai, aglay dinon mein khali waqt milta hai, na milay to saaf batata hai. **(Cycle 23 mein fix)**
- [x] 625. [Docs][IMP] Masla: Shell badalnay par cache purana v22 tha, help/privacy/terms meta adhoora tha, kuch rang token ke baghair thay aur test ginati docs mein purani reh jati. Fix: Cache v23 hai, meta mukammal hai, backdrop/print/avatar token par hain, har zinda doc mein test ginati 255 hai. **(Cycle 23 mein fix)**

## Cycle 24 (Agent 24, 2026-12-12)
- [x] 626. [Security][BUG] Masla: Share link ka asal token rate-limit key mein saaf save hota tha, DB parhny wala link chala sakta tha. Fix: Key mein sirf token ka hash rehta hai. **(Cycle 24 mein fix)**
- [x] 627. [Security][BUG] Masla: Password badalne par purana reset token zinda rehta tha. Fix: Change-password reset token bhi band karta hai. **(Cycle 24 mein fix)**
- [x] 628. [Backend][BUG] Masla: Verify-email ki purani koshish beech mein banay naye verify token ko bhi saaf kar sakti thi. Fix: Update asal token aur expiry par bandha hai. **(Cycle 24 mein fix)**
- [x] 629. [Security][BUG] Masla: Invite dobara ban jaye to purana token naye invite/role ko active kar sakta tha. Fix: Accept update invite token, haal aur expiry par bandha hai. **(Cycle 24 mein fix)**
- [x] 630. [Security][BUG] Masla: Secret wali provider calls redirect follow karti theen, key/token doosri jagah ja sakta tha. Fix: Auth webhook, analytics, provider verify/refresh aur publish redirect nahi lete. **(Cycle 24 mein fix)**
- [x] 631. [Performance][IMP] Masla: Provider ka bara jawab pehle poora memory mein ata tha, had baad mein check hoti thi. Fix: Jawab stream mein had tak parha jata hai, zyada ho to wahin rukta hai. **(Cycle 24 mein fix)**
- [x] 632. [Performance][IMP] Masla: Analytics CSV ki saari lines memory mein jama ho kar phir jati theen. Fix: CSV line line karke stream hoti hai. **(Cycle 24 mein fix)**
- [x] 633. [Flows][BUG] Masla: Sync ke kuch hisay server par save ho jayen aur baad wala hisa fail ho jaye to jawab poora fail jaisa ata tha. Fix: Save hue hisay aur ruka hua hisa naam ke saath sach mein bataya jata hai. **(Cycle 24 mein fix)**
- [x] 634. [Backend][BUG] Masla: Publish jawab mein aik jagah published aur doosri jagah failed/awaiting_review ho, ya saaf Error text ho, tab bhi published lag sakta tha. Fix: Saari haalatain milti hain, takrao ya Error nakami hai. **(Cycle 24 mein fix)**
- [x] 635. [Security][BUG] Masla: Encrypted token ka kata IV/auth tag bhi decrypt mein chal sakta tha. Fix: IV 12, tag 16, ciphertext khali na ho aur shakl asal base64url ho. **(Cycle 24 mein fix)**
- [x] 636. [Backend][BUG] Masla: Posted post baghair date bhejo to khud lagi date idempotency fingerprint mein thi, aglay din wahi retry 409 deti thi. Fix: Khud lagi date fingerprint se bahar hai. **(Cycle 24 mein fix)**
- [x] 637. [Security][BUG] Masla: Account delete ke baad email rate-limit, audit aur pending invite mein peeche reh jati thi. Fix: Teeno jagah se email saaf hoti hai. **(Cycle 24 mein fix)**
- [x] 638. [Security][BUG] Masla: Invite link backend address khali field mein chup chaap laga deta tha, password ghalat server par ja sakta tha. Fix: Server ka naam login se pehle saaf dikhta hai. **(Cycle 24 mein fix)**
- [x] 639. [UX][BUG] Masla: Calendar ka hafta/mahina device ghari se khulta tha, Karachi aaj se nahi. Fix: Hafta aur mahina Karachi tareekh se khulte hain. **(Cycle 24 mein fix)**
- [x] 640. [UX][BUG] Masla: Queue search mein sirf @ likhne par saari posts aa jati theen. Fix: Khali account search match nahi karta. **(Cycle 24 mein fix)**
- [x] 641. [Flows][BUG] Masla: Composer draft phone wali photo/video chup chaap chor deta tha, reload par ghayab ho jati thi. Fix: Draft haal mein saaf likha ata hai ke file dobara lagani hogi. **(Cycle 24 mein fix)**
- [x] 642. [Flows][BUG] Masla: Notes mein __proto__ wali key save hi nahi hoti thi. Fix: Notes baghair prototype walay object mein rehte hain. **(Cycle 24 mein fix)**
- [x] 643. [UX][BUG] Masla: Manual platform connect karne par Facebook Groups khul jata tha, chahe platform koi aur ho. Fix: Manual platform par ghalat site nahi khulti, sach wala confirm ata hai. **(Cycle 24 mein fix)**
- [x] 644. [UX][BUG] Masla: Inbox jawab saaf karne par bhi haal Jawab diya rehta tha. Fix: Jawab saaf ho to haal Parha par wapis ata hai. **(Cycle 24 mein fix)**
- [x] 645. [UX][BUG] Masla: Bio link naam ki had tool mein 60 thi, import/backend mein 120, aik naam aik jagah chalta doosri jagah rukta tha. Fix: Had har jagah 120 hai. **(Cycle 24 mein fix)**
- [x] 646. [UX][BUG] Masla: Backup, CSV aur notification ki tareekh device ghari par thi, backup umar Karachi se ginni jati thi. Fix: Teeno Karachi tareekh par hain. **(Cycle 24 mein fix)**
- [x] 647. [Performance][IMP] Masla: Share links ke client jawab 50 tak aik aik karke load hotay thay, mobile par dair lagti thi. Fix: Jawab 5,5 ke batch mein load hotay hain, tartib aur seen hisaab waisa hi hai. **(Cycle 24 mein fix)**
- [x] 648. [Flows][BUG] Masla: Bulk add guzri date ya aaj ke guzray best time wali post ready bana deta tha, wo foran overdue ho jati thi. Fix: Aisi post draft rehti hai aur wajah toast mein ati hai. **(Cycle 24 mein fix)**
- [x] 649. [Flows][BUG] Masla: Calendar drag aaj ke guzray waqt wali draft ko ready kar deta tha. Fix: Ready sirf tab hoti hai jab asal due waqt aagay ho. **(Cycle 24 mein fix)**
- [x] 650. [Flows][BUG] Masla: CSV import mein skip hui line duplicate nishaan laga deti thi, baad wali sahi wahi line bhi skip ho jati thi. Fix: Duplicate nishaan sirf asal add honay par lagta hai. **(Cycle 24 mein fix)**
- [x] 651. [Docs][IMP] Masla: Shell badalnay par cache purana v23 tha, mask rang token ke baghair tha aur test ginati docs mein purani reh jati. Fix: Cache v24 hai, mask token par hai, har zinda doc mein test ginati 263 hai. **(Cycle 24 mein fix)**

## Cycle 25 (Agent 25, 2026-12-12)
- [x] 652. [Backend][BUG] Masla: Platform 'constructor' ya '__proto__' bhejne par inherited function platform ban jata tha aur API 500 deti thi. Fix: Alias sirf apni key par chalta hai, anjaan platform saaf 400 hai. **(Cycle 25 mein fix)**
- [x] 653. [Backend][BUG] Masla: MCP aur connect alias mein bhi 'constructor' asal platform jaisa bartao karta tha. Fix: MCP/connect dono par alias own-key par hai. **(Cycle 25 mein fix)**
- [x] 654. [Flows][BUG] Masla: Tool import mein platform/status/inbox/variant 'constructor' ho to wo asal maan liya jata tha. Fix: Har jagah own-key jaanch hai, aisi value draft/drop hoti hai. **(Cycle 25 mein fix)**
- [x] 655. [Security][BUG] Masla: Unknown field jaanch 'constructor'/'toString' ko maloom field maan leti thi, typo chup chaap nikal jata tha. Fix: Field jaanch own-key par hai. **(Cycle 25 mein fix)**
- [x] 656. [Security][BUG] Masla: Naam, account, workspace aur share jawab mein control/bidi-override harf pehchan ulti dikha sakte thay. Fix: Backend/MCP par aise harf mana hain, ZWNJ/ZWJ mehfooz hain. **(Cycle 25 mein fix)**
- [x] 657. [Flows][BUG] Masla: Tool sanitize control/bidi harf waisay hi rakhta tha, purana/import data pehchan ulta dikhata tha. Fix: Sanitize par aise harf nikal jatay hain, Urdu/emoji wale harf rehte hain. **(Cycle 25 mein fix)**
- [x] 658. [Backend][BUG] Masla: Ready/posted post ka pehla comment backend/MCP par platform had se lamba ja sakta tha, tool rokta tha. Fix: Ready/posted par comment platform had mein hai, draft mein reh sakta hai. **(Cycle 25 mein fix)**
- [x] 659. [UX][BUG] Masla: Website try-box aur tool import pehle comment ki had har platform par 2,200 mantay thay. Fix: Had platform wali hai, X par 280 aur Facebook par zyada. **(Cycle 25 mein fix)**
- [x] 660. [UX][BUG] Masla: Composer ya status se guzra waqt Ready karne par post baghair bataye foran due ho jati thi. Fix: Composer/status par confirm hai, bulk toast mein foran due ginati ati hai. **(Cycle 25 mein fix)**
- [x] 661. [Backend][BUG] Masla: Due, queue, share-links aur sync list par anjaan query chup chaap ignore hoti thi. Fix: Anjaan query par saaf 400 hai. **(Cycle 25 mein fix)**
- [x] 662. [Backend][BUG] Masla: Auth, workspace, share aur refresh par typo wala body field chup chaap ignore hota tha. Fix: Har route sirf apnay field leta hai, baqi saaf mana hai. **(Cycle 25 mein fix)**
- [x] 663. [Flows][BUG] Masla: 'Ä' ki composed aur decomposed shaklain alag account/brand ban jati theen. Fix: Milan NFC par hai, backend aur tool dono mein. **(Cycle 25 mein fix)**
- [x] 664. [Flows][BUG] Masla: CSV mein duplicate header par doosra column aur extra cell wala data chup chaap ur jata tha. Fix: Duplicate header saaf mana hai, extra cell wali line skip ginati mein ati hai. **(Cycle 25 mein fix)**
- [x] 665. [Security][BUG] Masla: Naya password sirf spaces ya control harf wala bhi ban jata tha. Fix: Register/change/reset par aisa password mana hai, purana login phir bhi chalta hai. **(Cycle 25 mein fix)**
- [x] 666. [Backend][BUG] Masla: Newline/backslash wala link parser aik shakl samajhta tha aur save doosri shakl hoti thi. Fix: Aisa link mana hai, asal href hi save hota hai. **(Cycle 25 mein fix)**
- [x] 667. [Flows][BUG] Masla: Sirf '@' wala account/brand ban jata tha aur khali naam se milan takra jata tha. Fix: Sirf @ wala naam backend/MCP/tool teeno par nahi banta. **(Cycle 25 mein fix)**
- [x] 668. [Backend][BUG] Masla: Post history ki tareekh 'not-a-date' ya mustaqbil ki bhi save ho jati thi. Fix: History tareekh asal aur aaj tak ki ho, tool sanitize bhi wahi rakhta hai. **(Cycle 25 mein fix)**
- [x] 669. [Design][IMP] Masla: Website par Review aur Ready ka rang aik hi tha, tool mein alag tha. Fix: Review ka rang accent hai, Ready se saaf alag. **(Cycle 25 mein fix)**
- [x] 670. [Performance][IMP] Masla: Chart har row par poori stats list dobara ghumata tha, mobile par sust tha. Fix: Series aik dafa map mein banti hai. **(Cycle 25 mein fix)**
- [x] 671. [Docs][IMP] Masla: Shell badalnay par cache purana v24 tha aur test ginati docs mein purani reh jati. Fix: Cache v25 hai, har zinda doc mein test ginati 271 hai. **(Cycle 25 mein fix)**

## Cycle 26 (Agent 26, 2026-12-12)
- [x] 672. [Backend][BUG] Masla: Account/handle mein '?', '#' ya beech wala '/' chal jata tha, profile link toot-ta tha aur publish guard kabhi milta hi nahi tha. Fix: Aisi shakl backend/connect/MCP/tool sab par mana hai, Reddit wala 'u/naam' aur space wala page naam chalta hai. **(Cycle 26 mein fix)**
- [x] 673. [Flows][BUG] Masla: Outreach follow-up ki tareekh DM se pehle bhi save ho jati thi, due hisaab aur list dono ghalat thay. Fix: Backend tartib jaanchta hai, tool sanitize ulti tareekh DM wali par lata hai. **(Cycle 26 mein fix)**
- [x] 674. [Backend][BUG] Masla: Due list ki tartib date/time string par thi, New York wali kal ki post Karachi aaj subah wali se pehle aa jati thi halanke asal due baad mein tha. Fix: Tartib asal due waqt (post ke timezone se badla hua) par hai. **(Cycle 26 mein fix)**
- [x] 675. [Security][BUG] Masla: Provider post link newline/backslash ke saath raw save hota tha, parser aik shakl samajhta tha aur detail mein doosri rehti thi. Fix: Ajeeb harf wala link nahi jata, asal href hi save hota hai. **(Cycle 26 mein fix)**
- [x] 676. [Backend][BUG] Masla: Scheduler guard, analytics summary/refresh aur provider pehchan mein NFC milan nahi tha, Ä ki do shaklain alag account/series ban jati theen. Fix: Har jagah NFC milan hai, tool analytics mein bhi. **(Cycle 26 mein fix)**
- [x] 677. [UX][BUG] Masla: Website try-box mein ghalat media link tool mein chup chaap ghayab ho jata tha, aur khali caption bhi tool khol deta tha. Fix: Website yahin saaf wajah deti hai, khali par bhi rukti hai. **(Cycle 26 mein fix)**
- [x] 678. [Backend][BUG] Masla: API search SQLite LIKE par thi jo sirf ASCII case milati hai, 'äbc' se 'ÄBC' wali post milti hi nahi thi. Fix: Search omni_search (NFC + Unicode lower) par hai. **(Cycle 26 mein fix)**
- [x] 679. [Security][IMP] Masla: Base64 encryption key baghair '=' ke ruk jati thi halanke docs base64 kehtay hain, aur zero/dohrati key aur production mein dohrata JWT secret chal jata tha. Fix: Dono base64 shaklain chalti hain, kamzor key/secret saaf mana hai. **(Cycle 26 mein fix)**
- [x] 680. [Product features][IMP] Masla: MCP tools par parhna/badalna/delete ka nishaan nahi tha, client ko pata hi nahi chalta tha konsa tool khatarnak hai. Fix: Har tool par readOnly/destructive/idempotent annotations hain. **(Cycle 26 mein fix)**
- [x] 681. [Product features][IMP] Masla: MCP create_post mein recycle aur variants thay hi nahi, AI wali post tool/API se adhoori banti thi. Fix: Dono field asal jaanch ke saath save hotay hain. **(Cycle 26 mein fix)**
- [x] 682. [UX][BUG] Masla: Tool ki search (queue, outreach, accounts, connect, inbox, analytics, library, command) NFC par nahi thi, Ä ki doosri shakl likhne par record nahi milta tha. Fix: Search dono taraf NFC par hai. **(Cycle 26 mein fix)**
- [x] 683. [Flows][BUG] Masla: CSV export par formula rok ke liye laga apostrophe wapis import par caption/brand ka hisa ban jata tha. Fix: Import woh nishaan utaar kar asal text lata hai. **(Cycle 26 mein fix)**
- [x] 684. [Flows][BUG] Masla: CSV parser CR wali line ko line hi nahi manta tha aur quoted cell mein CRLF ka CR caption mein reh jata tha. Fix: CR/CRLF dono asal line break hain. **(Cycle 26 mein fix)**
- [x] 685. [UX][BUG] Masla: Bio link duplicate jaanch poora URL chhota kar deti thi, path ke baray/chhotay harf walay do alag link aik maan liye jatay thay. Fix: Sirf host chhota hota hai, path asal rehta hai. **(Cycle 26 mein fix)**
- [x] 686. [Performance][IMP] Masla: Sync pull saari rows pehle memory mein la kar aik bara JSON banata tha. Fix: Jawab hisa hisa karke stream hota hai, shakl bilkul wahi hai. **(Cycle 26 mein fix)**
- [x] 687. [Flows][BUG] Masla: Inbox sender mein poora profile link aur brand mein '@a/b' jaisi shakl chal jati thi, pehchan kabhi milti hi nahi thi. Fix: Naam wala brand/sender chalta hai, link aur kharab @handle mana hai, backend/MCP/tool teeno par. **(Cycle 26 mein fix)**
- [x] 688. [Performance][IMP] Masla: Website service worker register hi nahi karti thi, pehli visit website se ho to offline kuch nahi milta tha. Fix: Website bhi wahi service worker register karti hai. **(Cycle 26 mein fix)**
- [x] 689. [Backend][IMP] Masla: Scheduler ke aakhri round ki ginati mein skipped posts ati hi nahi theen, health par haal adhoora lagta tha. Fix: Skipped ginati bhi ati hai. **(Cycle 26 mein fix)**
- [x] 690. [Design][IMP] Masla: Help/privacy/terms par light theme mein bhi browser chrome dark rehta tha, theme-color sirf tool/website par badalta tha. Fix: theme.js har page par theme-color theme ke saath rakhta hai. **(Cycle 26 mein fix)**
- [x] 691. [Docs][IMP] Masla: Shell badalnay par cache purana v25 tha aur test ginati docs mein purani reh jati. Fix: Cache v26 hai, har zinda doc mein test ginati 279 hai. **(Cycle 26 mein fix)**

## Cycle 27 (Agent 27, 2026-12-12)
- [x] 692. [Flows][BUG] Masla: Aaj ki date par aagay ka waqt (23:59) subah hi posted ban jata tha, sirf date mustaqbil check hoti thi. Fix: Backend/MCP/tool (composer, status, bulk, CSV, sanitize) sab par posted ka asal waqt mustaqbil ka nahi hota. **(Cycle 27 mein fix)**
- [x] 693. [Backend][BUG] Masla: Analytics summary ki kul ginati wali key NFC par nahi thi, decomposed account ke 366 record 365 dikhtay thay. Fix: Ginati wali key bhi NFC par hai. **(Cycle 27 mein fix)**
- [x] 694. [Flows][BUG] Masla: Sync duplicate/natural milan NFC par nahi tha, Ä ki do shaklain do brand/account/library record ban jati theen. Fix: Sync ka har milan NFC par hai. **(Cycle 27 mein fix)**
- [x] 695. [Flows][BUG] Masla: Sync bio duplicate poora URL chhota kar deta tha, path case walay do alag link duplicate par sync gira detay thay. Fix: Sirf host chhota hota hai, path asal rehta hai. **(Cycle 27 mein fix)**
- [x] 696. [Product features][BUG] Masla: MCP create_post lamba caption chhoti X variant ke saath bhi rok deta tha, API/tool par wo chalti thi. Fix: MCP limit asal (variant wali) shakl par hai. **(Cycle 27 mein fix)**
- [x] 697. [Backend][BUG] Masla: Provider handle milan NFC par nahi tha, aur kharab external id/scopes chup chaap khali ho kar connected lag jata tha. Fix: Handle NFC par hai, kharab pehchan/scopes saaf mana hain. **(Cycle 27 mein fix)**
- [x] 698. [Backend][BUG] Masla: Health, me, export, share aur kuch delete/refresh/leave raston par anjaan query/body chup chaap ignore hota tha. Fix: Har rasta sirf apnay field leta hai, baqi saaf 400 hai. **(Cycle 27 mein fix)**
- [x] 699. [Backend][BUG] Masla: Token expiry 2026-02-30 jaisi kharab tareekh 2 March ban kar aagay barh jati thi. Fix: Expiry asal tareekh ho, backend/scheduler/MCP teeno par. **(Cycle 27 mein fix)**
- [x] 700. [Security][IMP] Masla: expires_in par 10 saal ki had thi lekin token_expires_at saal 9999 tak ja sakti thi. Fix: Har rastay par expiry 10 saal ke andar hai. **(Cycle 27 mein fix)**
- [x] 701. [Backend][BUG] Masla: Scheduler due posts date/time string ki tartib mein publish karta tha, New York wali post Karachi subah wali se pehle ja sakti thi. Fix: Tartib asal due waqt par hai, pehli 50 bhi usi tartib se chunti hain. **(Cycle 27 mein fix)**
- [x] 702. [Security][BUG] Masla: Provider post_id mein newline/control harf queue detail ki line tor kar jhooti doosri line bana sakta tha. Fix: Aisi pehchan detail mein nahi jati. **(Cycle 27 mein fix)**
- [x] 703. [Flows][BUG] Masla: Tool sanitize variant text mein control/bidi harf rehne deta tha, phir poora sync server par girta tha. Fix: Variant bhi saaf hota hai, jaisay caption. **(Cycle 27 mein fix)**
- [x] 704. [Flows][BUG] Masla: Import par duplicate bio link reh jata tha aur sort bhi takrata tha, sync duplicate par girta tha. Fix: Pehla link rehta hai, sort dobara lagta hai, naya link akhir mein lagta hai. **(Cycle 27 mein fix)**
- [x] 705. [UX][BUG] Masla: Tool mein account/library/media/outreach duplicate milan NFC par nahi tha, Ä ki doosri shakl doosra record ban jati thi. Fix: Har milan NFC par hai. **(Cycle 27 mein fix)**
- [x] 706. [Flows][BUG] Masla: Inbox sender sirf '@' bhi ban jata tha, pehchan khali naam se takrati thi. Fix: Sirf @ wala sender backend/tool dono par nahi banta. **(Cycle 27 mein fix)**
- [x] 707. [Flows][BUG] Masla: Outreach jawab/band ki tareekh follow-up se pehle bhi save ho jati thi, tartib jhooti thi. Fix: Backend tartib jaanchta hai, tool sanitize ulti tareekh sahi jagah lata hai. **(Cycle 27 mein fix)**
- [x] 708. [UX][BUG] Masla: Share approve par guzra waqt wali post chup chaap foran due ho jati thi, client ko pata hi nahi chalta tha. Fix: Jawab aur tool dono saaf kehtay hain ke post foran due hai. **(Cycle 27 mein fix)**
- [x] 709. [Accessibility][IMP] Masla: Reduced motion par bhi fade/pulse animation chalti thi, aur forced colors mein focus ring ghayab ho jata tha. Fix: Animation band hai, forced colors mein focus outline nazar ata hai. **(Cycle 27 mein fix)**
- [x] 710. [Copy][BUG] Masla: Website kehti thi accounts sirf official OAuth se connect hotay hain, halanke connect provider (BulkPublish) ke screen se hota hai. Fix: Website/help/privacy/terms sach kehtay hain, password kabhi nahi manga jata. **(Cycle 27 mein fix)**
- [x] 711. [Docs][IMP] Masla: Shell badalnay par cache purana v26 tha aur test ginati docs mein purani reh jati. Fix: Cache v27 hai, har zinda doc mein test ginati 287 hai. **(Cycle 27 mein fix)**

## Cycle 28 (Agent 28, 2026-12-12)
- [x] 712. [Backend][BUG] Masla: POST raston par anjaan query chup chaap chal jati thi, connections/start par query se workspace bhi badal jata tha. Fix: Auth, sync, analytics, queue, share, connections aur workspaces sab par anjaan query 400 hai. **(Cycle 28 mein fix)**
- [x] 713. [Security][BUG] Masla: Aik grapheme mein hazaaron combining nishan ghusa kar lambai ki had paar ho jati thi, password/account/share/tool sab par. Fix: Grapheme had ke saath asal lambai ki had bhi hai, emoji/ZWJ ke liye jagah rakhi hai. **(Cycle 28 mein fix)**
- [x] 714. [Backend][BUG] Masla: Analytics refresh mein khali duplicate pehle aa kar baad walay asal number walay record ko duplicate bana deta tha. Fix: Duplicate sirf number walay record par lagta hai. **(Cycle 28 mein fix)**
- [x] 715. [Backend][BUG] Masla: Number baghair analytics record 0 ban kar latest ho jata tha. Fix: Naye record mein kam az kam aik number lazmi hai. **(Cycle 28 mein fix)**
- [x] 716. [Flows][BUG] Masla: Outreach/inbox ki khali tareekh API par khali rehti thi, tool par aaj ban jati thi, hisaab alag tha. Fix: Backend bhi Karachi aaj ki tareekh aur status tareekhein bhar deta hai. **(Cycle 28 mein fix)**
- [x] 717. [UX][BUG] Masla: Publish ho chuki ya bohat purani copy-paste post par retry kehta tha scheduler khud uthayega, jo sach nahi tha. Fix: Note asal haal kehta hai, dobara bhejne ka sahi tareeqa bhi. **(Cycle 28 mein fix)**
- [x] 718. [UX][IMP] Masla: Share approve/changes record ho kar status na badlay to wajah khamoshi mein reh jati thi. Fix: Jawab aur tool dono wajah saaf kehtay hain. **(Cycle 28 mein fix)**
- [x] 719. [Security][BUG] Masla: Token refresh par provider ki pehchan, platform, handle aur scopes jaanchay baghair lag jatay thay, token ke aas paas jagah bhi save hoti thi. Fix: Refresh par bhi connect wali jaanch hai, doosray account ka token mana hai, scopes save hotay hain. **(Cycle 28 mein fix)**
- [x] 720. [Backend][BUG] Masla: Publish idempotency pehchan mein connection nahi tha, account khali ho to doosra connection wahi pehchan le sakta tha. Fix: Workspace aur asal account (post ya connection handle) pehchan mein hain, reconnect par bhi wahi pehchan rehti hai. **(Cycle 28 mein fix)**
- [x] 721. [Backend][BUG] Masla: MCP list_posts tartib date/time string par thi, doosray timezone wali post ghalat jagah ati thi. Fix: Tartib asal due waqt par hai. **(Cycle 28 mein fix)**
- [x] 722. [Flows][BUG] Masla: Composer caption server ki 70,000 had se lamba ja sakta tha, aur status/bulk/calendar par pehla comment limit baghair ready ho jata tha. Fix: Dono haden har rastay par hain. **(Cycle 28 mein fix)**
- [x] 723. [Flows][BUG] Masla: Copy mein caption kat-ta tha lekin pehla comment poora lamba chala jata tha. Fix: Copy mein comment bhi platform had par kat-ta hai, warning bhi ati hai. **(Cycle 28 mein fix)**
- [x] 724. [Flows][BUG] Masla: CSV import sirf @ wala account, ready par lamba pehla comment aur ajeeb harf wali lines le leta tha jo baad mein sync tor-ti theen. Fix: Aisi lines skip hoti hain, ginati mein ati hain. **(Cycle 28 mein fix)**
- [x] 725. [Flows][BUG] Masla: Link 500 ke andar check ho kar asal href mein 500 se lamba ban jata tha (Unicode/punycode), phir server mana karta tha. Fix: Tool, website aur CSV asal href ki lambai check kartay hain. **(Cycle 28 mein fix)**
- [x] 726. [Flows][BUG] Masla: Saal 0999 jaisi asal tareekh tool par gir jati thi, backend usay manta tha. Fix: Tareekh jaanch backend jaisi hai, saal chaar hindsay mein likha jata hai. **(Cycle 28 mein fix)**
- [x] 727. [Security][BUG] Masla: Adhoori base64 wali data photo sahi mani jati thi. Fix: Base64 lambai aur padding ki asal shakl lazmi hai. **(Cycle 28 mein fix)**
- [x] 728. [Security][BUG] Masla: Backup import mein account overrides ki values aur custom accounts jaanchay baghair save ho jatay thay. Fix: Naam/handle/values ki had aur shakl jaanchi jati hai. **(Cycle 28 mein fix)**
- [x] 729. [Copy][BUG] Masla: MCP/PRODUCT docs kehtay thay accounts sirf official OAuth se connect hotay hain, halanke connect provider ke screen se hota hai. Fix: Docs sach kehtay hain, password kabhi nahi manga jata. **(Cycle 28 mein fix)**
- [x] 730. [UX][IMP] Masla: Calendar drag se ready post guzray waqt par baghair poochay foran due ho jati thi. Fix: Drag par bhi pehle poocha jata hai. **(Cycle 28 mein fix)**
- [x] 731. [Docs][IMP] Masla: Shell badalnay par cache purana v27 tha aur test ginati docs mein purani reh jati. Fix: Cache v28 hai, har zinda doc mein test ginati 295 hai. **(Cycle 28 mein fix)**

- [x] 732. [Backend][BUG] Masla: Saal 0099/0999 wali tareekh timezone badalnay par 9999 ya baghair zero ke ban jati thi, expiry jaanch bhi saal 0-99 ko 1900s samajhti thi. Fix: Backend, MCP aur tool mein asal saal setUTCFullYear se lagta hai, saal chaar hindsay mein likha jata hai. **(Cycle 29 mein fix)**
- [x] 733. [Security][BUG] Masla: Hazaaron teh wali variants/history JSON par server 500 deta tha. Fix: Stringify fail ho to saaf 400 hai, server nahi girta. **(Cycle 29 mein fix)**
- [x] 734. [Backend][BUG] Masla: MCP media link 500 ke andar check ho kar asal href mein 500 se lamba ban jata tha, phir tool/sync usay gira deta tha. Fix: MCP bhi asal href ki lambai check karta hai. **(Cycle 29 mein fix)**
- [x] 735. [Security][BUG] Masla: MCP variant mein hazaaron nishan aik grapheme ban kar ginati ko bohat bhari kar saktay thay. Fix: Variant par asal lambai ki had bhi hai. **(Cycle 29 mein fix)**
- [x] 736. [Flows][BUG] Masla: Number baghair analytics record import/pull par 0 ban kar latest ho jata tha. Fix: Aisa record gir jata hai, asal 0 likha ho to rehta hai. **(Cycle 29 mein fix)**
- [x] 737. [Flows][BUG] Masla: Website try-it se 70,000 se lamba caption tool mein chup chaap kat jata tha. Fix: Website wahin saaf rok kar wajah kehti hai. **(Cycle 29 mein fix)**
- [x] 738. [Flows][BUG] Masla: Composer draft/review ko bhi platform limit se lamba save nahi karne deta tha, backend/MCP/CSV mein ye chalti thi. Fix: Platform had sirf ready/posted par hai, asal 70,000/5,000 had har haal mein hai. **(Cycle 29 mein fix)**
- [x] 739. [Flows][BUG] Masla: Bulk add mein draft banne wali lambi line bhi skip ho jati thi. Fix: Sirf ready banne wali line par platform had hai, draft save hoti hai. **(Cycle 29 mein fix)**
- [x] 740. [Flows][BUG] Masla: Status cycle se lambi draft caption check baghair ready/posted ho jati thi, phir sync girta tha. Fix: Caption (variant ho to wahi) limit check hota hai. **(Cycle 29 mein fix)**
- [x] 741. [Flows][BUG] Masla: Cross-post mein pehla comment doosray platform ki had se lamba chala jata tha. Fix: Aisa platform skip hota hai, wajah bhi ati hai. **(Cycle 29 mein fix)**
- [x] 742. [Flows][BUG] Masla: Account add/edit mein poora link ya sirf @ handle ban jata tha, kharab/khali saved list asal accounts ura deti thi, duplicate bhi a jatay thay. Fix: Handle ki asal shakl jaanchi jati hai, khali list kuch nahi urati, duplicate girtay hain. **(Cycle 29 mein fix)**
- [x] 743. [Flows][BUG] Masla: Kharab queue slot record (array na ho) queue screen gira sakta tha. Fix: Slot saaf hotay hain, kharab ho to asal teen waqt atay hain. **(Cycle 29 mein fix)**
- [x] 744. [Flows][BUG] Masla: Outreach CSV round-trip mein status ki tareekhein ghayab ho jati theen, follow-up hisaab badal jata tha. Fix: status_date aur status_dates jatay aur jaanch kar wapis atay hain. **(Cycle 29 mein fix)**
- [x] 745. [Flows][BUG] Masla: CSV import caption/comment/note ke kinare walay spaces kaat deta tha. Fix: Ye fields asal shakl mein atay hain, formula wala apostrophe phir bhi utarta hai. **(Cycle 29 mein fix)**
- [x] 746. [Flows][BUG] Masla: Backend pull par connected nishaan saaf kiye baghair save hotay thay, anjaan platform ginati barha sakta tha. Fix: Pull par bhi connected saaf hota hai. **(Cycle 29 mein fix)**
- [x] 747. [Backend][BUG] Masla: Queue due_at post ke apne timezone mein tha, retry Karachi waqt se milata tha, doosray timezone wali publish shuda post pehchani nahi jati thi. Fix: Nayi row Karachi due par hai, purani row bhi pehchani jati hai. **(Cycle 29 mein fix)**
- [x] 748. [UX][BUG] Masla: Retry mein fail entry saaf ho to note hamesha publish line kehta tha, publish shuda/queued haalat dab jati thi. Fix: Note pehle asal haalat kehta hai. **(Cycle 29 mein fix)**
- [x] 749. [UX][BUG] Masla: Share note team chhorne walay creator ko editor kehta tha, posted post ko ready nahi kehta tha. Fix: Note asal wajah kehta hai. **(Cycle 29 mein fix)**
- [x] 750. [Security][BUG] Masla: Register naam mein hazaaron nishan aik grapheme ban kar bohat bara naam save ho sakta tha. Fix: Naam par asal lambai ki had hai. **(Cycle 29 mein fix)**
- [x] 751. [Flows][BUG] Masla: Backup import account overrides ko string samajhta tha, asal {name,user} shakl hamesha ruk jati thi. Fix: Asal shakl jaanch kar wapis ati hai. **(Cycle 29 mein fix)**
- [x] 752. [Docs][IMP] Masla: Shell badalnay par cache purana v28 tha aur test ginati docs mein purani reh jati. Fix: Cache v29 hai, har zinda doc mein test ginati 303 hai. **(Cycle 29 mein fix)**

## Cycle 30 (Agent 30, 2026-12-12)
- [x] 753. [Security][BUG] Masla: Sirf ZWJ/ZWNJ/combining nishan wala text dikhta hi nahi tha, phir bhi caption, brand, workspace, naam, share comment aur variant ban jata tha, na-dikhne wali variant platform limit bhi bacha leti thi. Fix: Backend, MCP, tool aur website sab par dikhne wala text lazmi hai, Urdu ZWNJ aur emoji ZWJ waisay hi chaltay hain. **(Cycle 30 mein fix)**
- [x] 754. [Flows][BUG] Masla: Band brand dobara shuru karne par purani follow-up/jawab tareekhein reh jati theen, nayi DM se pehle ki tareekh sync gira deti thi, aur peeche walay status ka toast aaj ki tareekh kehta tha. Fix: Dobara shuru par sirf nayi sent tareekh rehti hai, toast asal status tareekh kehta hai. **(Cycle 30 mein fix)**
- [x] 755. [Flows][BUG] Masla: Instagram post/reel/explore link brand @p ya @reel ban jata tha, @handle wala link kachra brand banta tha. Fix: Reserved raste brand nahi bantay, @handle asal handle banta hai. **(Cycle 30 mein fix)**
- [x] 756. [Flows][BUG] Masla: Duplicate jaanch account nahi dekhti thi, wahi caption doosray Instagram account par composer, CSV, cross-post aur recycle copy mein duplicate lagta tha. Fix: Har duplicate jaanch usi account par hai. **(Cycle 30 mein fix)**
- [x] 757. [UX][BUG] Masla: Date sort mein queue move/drag manual order chup chaap badal deta tha, screen par kuch nahi hota tha. Fix: Move par pehle Mera order sort lagta hai aur wajah saaf ati hai. **(Cycle 30 mein fix)**
- [x] 758. [UX][IMP] Masla: Calendar ke +N aur walay button se queue baghair filter khulti thi, us din ki posts dhundni parti theen. Fix: Queue usi din ki tareekh se filter ho kar khulti hai. **(Cycle 30 mein fix)**
- [x] 759. [Performance][IMP] Masla: 70,000 wala caption aur lamba pehla comment queue/dashboard mein poora chapta tha, mobile sust ho jata tha. Fix: List mein kata hua hissa dikhta hai, poora Edit/Copy mein hai. **(Cycle 30 mein fix)**
- [x] 760. [Analytics][BUG] Masla: Platform-kul record aur usi platform ke named accounts dono hon to kul followers do dafa ginay jatay thay, tool aur backend dono par. Fix: Named accounts asal ginati hain, kul wala card rehta hai lekin do dafa nahi gina jata. **(Cycle 30 mein fix)**
- [x] 761. [Backend][BUG] Masla: Analytics summary mein account normalized ho kar @ aur baray harf kho deta tha. Fix: Account asal shakl mein ata hai, normalized key sirf milan ke liye hai. **(Cycle 30 mein fix)**
- [x] 762. [Backend][BUG] Masla: Ready post par share approve se approved_by badal jata tha lekin sync version nahi barhta tha, doosra device purana haal rakhta tha. Fix: Personal post par approval bhi sync version barhata hai. **(Cycle 30 mein fix)**
- [x] 763. [Flows][BUG] Masla: Khali history entry {} aur na-dikhne wali history baat save ho jati thi, tool mein khali line dikhti thi. Fix: Backend par tareekh aur dikhne wali baat dono lazmi hain, tool sanitize bhi khali entry girata hai. **(Cycle 30 mein fix)**
- [x] 764. [Performance][IMP] Masla: Tool aur website preview har key par poora lamba caption segment karte thay, website par bara paste page rok deta tha. Fix: Preview limit+280 tak segment karta hai, website ginati 70,001 par ruk kar sach kehti hai, comment/media display bhi had mein hai. **(Cycle 30 mein fix)**
- [x] 765. [Copy][BUG] Masla: llms files tool ko one HTML file aur no post/account limits kehti theen, website FAQ ghayab Library section ki taraf bhejti thi. Fix: Copy asal file shakl, 5,000 wali safety had aur saved-items section kehti hai. **(Cycle 30 mein fix)**
- [x] 766. [Mobile][IMP] Masla: Tablet (coarse pointer, bari screen) par more-menu, sidefoot, item buttons 36-38px thay aur checkbox 18px tha. Fix: Coarse pointer par sab dabane wali cheezain 44px hain, checkbox 24px hai. **(Cycle 30 mein fix)**
- [x] 767. [UX][BUG] Masla: Hook madad emoji ko aadha kaat deti thi, lambi pehli line poora button ban jati thi, aik option mein em dash tha. Fix: Grapheme par katai, 120 ki had, saaf option. **(Cycle 30 mein fix)**
- [x] 768. [Flows][IMP] Masla: CSV export team post aur phone wali photo chup chaap chhor deta tha, import par team post personal ban jati thi aur pata nahi chalta tha. Fix: Export toast dono baatain gin kar kehta hai. **(Cycle 30 mein fix)**
- [x] 769. [Backend][IMP] Masla: Secret URL jaanch IPv6 localhost [::1] ko local nahi manti thi, local webhook/refresh ruk jata tha. Fix: [::1] bhi local hai, bahar wala http ab bhi mana hai. **(Cycle 30 mein fix)**
- [x] 770. [UX][BUG] Masla: Shortcuts band honay par bhi ? chalta tha, doosray dialog ke upar shortcuts khul jata tha, key dabaye rakhne se baar baar chalta tha. Fix: Band matlab band, dialog ke upar nahi khulta, repeat nahi chalta. **(Cycle 30 mein fix)**
- [x] 771. [Performance][IMP] Masla: Analytics tafseel chart hazaaron record par hazaaron column bana deta tha. Fix: Chart aakhri 60 record dikhata hai aur kul ginati saaf kehta hai. **(Cycle 30 mein fix)**
- [x] 772. [Docs][IMP] Masla: Shell badalnay par cache purana v29 tha aur test ginati docs mein purani reh jati. Fix: Cache v30 hai, har zinda doc mein test ginati 310 hai. **(Cycle 30 mein fix)**

## Cycle 31 (Agent 31, 2026-12-12)
- [x] 773. [Flows][BUG] Masla: Tool import/sanitize par ready post baghair date, limit se lambi ready/posted, na-dikhne wala comment/variant/account reh jata tha aur poora sync server par girta tha, composer bhi na-dikhne wala comment/variant le leta tha. Fix: Aisi post draft rehti hai, na-dikhne wala comment/variant/account saaf hota hai, composer yahin rokta hai. **(Cycle 31 mein fix)**
- [x] 774. [Analytics][BUG] Masla: Stats record mein number ki jagah true ya "abc" ho to wo 0 ban kar latest record ban jata tha. Fix: Kam az kam aik asal number lazmi hai, asal 0 phir bhi chalta hai. **(Cycle 31 mein fix)**
- [x] 775. [Flows][BUG] Masla: Media link ka na-dikhne wala naam, connected nishaan mein na-dikhne wala handle, aur account naam/handle mein sirf ZWJ reh jata tha, ginati aur sync dono kharab hotay thay. Fix: Har jagah dikhne wala naam/handle lazmi hai. **(Cycle 31 mein fix)**
- [x] 776. [Flows][BUG] Masla: Outreach from khali ya kharab ho to @pixel_2tech khud lag jata tha, DM ghalat account ke naam chala jata tha. Fix: Khali from khali rehta hai, list mein "account nahi likha" saaf dikhta hai, CSV par bhi yahi hai. **(Cycle 31 mein fix)**
- [x] 777. [Flows][BUG] Masla: CSV import na-dikhne wala caption/comment/variant/account le leta tha aur 5,000 ki had se aagay ja kar reload/sync par data kat-ta ya girta tha. Fix: Aisi line skip hoti hai, posts/outreach dono 5,000 par rukte hain. **(Cycle 31 mein fix)**
- [x] 778. [UX][IMP] Masla: Backup import ki ginati mein inbox, media links, notes aur connected nishaan nahi thay, skip ginati bhi adhoori thi, import andazay se hota tha. Fix: Ginati aur skip dono poori hain. **(Cycle 31 mein fix)**
- [x] 779. [Backend][BUG] Masla: Backend aur connect par @ ke peeche sirf ZWJ wala account/handle/from/sender chal jata tha, asal account se milan kabhi nahi hota tha. Fix: Dikhne wala handle lazmi hai, space wala page naam phir bhi chalta hai. **(Cycle 31 mein fix)**
- [x] 780. [Flows][BUG] Masla: CSV caption/comment/note ke kinare walay spaces bachata tha lekin backend sync aur MCP unhein kaat dete thay. Fix: Caption, comment, note, message, reply aur library content asal shakl mein rehtay hain, naam/handle/email trim waisay hi hai. **(Cycle 31 mein fix)**
- [x] 781. [Backend][BUG] Masla: Outreach aur inbox ki khud lagi tareekh idempotency fingerprint mein thi, aglay din wahi retry alag data lag kar 409 deti thi. Fix: Khud lagi tareekh fingerprint se bahar hai, bheji hui tareekh waisi hi hai. **(Cycle 31 mein fix)**
- [x] 782. [Backend][BUG] Masla: Library mein @foo aur foo naam walay set tool par alag thay lekin backend sync unhein duplicate keh kar poora sync gira deta tha. Fix: Library/bio naam mein @ asal harf hai, duplicate jaanch naam par hai. **(Cycle 31 mein fix)**
- [x] 783. [Backend][BUG] Masla: Client share view variant dikhata tha lekin owner ki share-links list asal caption dikhati thi, owner ko client se alag baat nazar ati thi. Fix: Owner list bhi wahi effective shakl dikhati hai. **(Cycle 31 mein fix)**
- [x] 784. [Analytics][BUG] Masla: Summary ka platformsWithData asal mein accounts gin raha tha, 4 Instagram account 4 platform lagtay thay. Fix: platformsWithData asal platform ginati hai, accountsWithData alag ata hai. **(Cycle 31 mein fix)**
- [x] 785. [Backend][IMP] Masla: IPv6 localhost [::1] secret URL par chalta tha lekin tool backend address, backup import aur scheduler publish URL par ruk jata tha. Fix: Teeno jagah [::1] local hai, bahar wala http ab bhi mana hai. **(Cycle 31 mein fix)**
- [x] 786. [Backend][BUG] Masla: Provider jawab mein ok/success/connected ki "false" string nakami nahi mani jati thi, post published lag sakti thi. Fix: "false" string bhi nakami hai, isError "false" kamyabi nahi rokta. Asal BulkPublish contract 70 par confirm hoga. **(Cycle 31 mein fix)**
- [x] 787. [Docs][IMP] Masla: MCP analytics_summary ki description "har platform" kehti thi halanke jawab har platform+account ka record hai. Fix: Description sach kehti hai. **(Cycle 31 mein fix)**
- [x] 788. [Backend][BUG] Masla: MCP par na-dikhne wala comment, account aur from_account chal jata tha. Fix: Optional field mein bhi dikhne wala text lazmi hai. **(Cycle 31 mein fix)**
- [x] 789. [Backend][IMP] Masla: MCP delete_post par idempotentHint true tha halanke doosri dafa delete par "Post nahi mili" error ata hai. Fix: Annotation sach hai, idempotentHint false hai. **(Cycle 31 mein fix)**
- [x] 790. [Backend][BUG] Masla: MCP ki aakhri JSON line ke baad newline na ho aur stdin band ho jaye to wo line chalti hi nahi thi, client ko jawab nahi milta tha. Fix: Band honay par bachi hui line bhi chalti hai. **(Cycle 31 mein fix)**
- [x] 791. [UX][BUG] Masla: Website try-it caption khali honay par bhi media/comment ke saath tool khol deti thi aur tool khamoshi se wapis aa jata tha, na-dikhne wala comment bhi ja sakta tha. Fix: Website caption lazmi kehti hai, na-dikhne wala comment rokta hai, tool par aya media/comment gum nahi hota. **(Cycle 31 mein fix)**
- [x] 792. [Performance][IMP] Masla: Analytics sparkline hazaaron points banati thi, record list saaray record aur dashboard saaray due DOM mein daal deta tha, mobile sust ho jata tha. Fix: Sparkline aakhri 60, record list pehlay 200, dashboard pehlay 20 due, baqi ki ginati saaf hai. **(Cycle 31 mein fix)**
- [x] 793. [Copy][BUG] Masla: OG image ab bhi "My 10 social accounts, in one file" kehti thi, halanke ginati aur file wali baat dono purani hain. Fix: OG svg, generator aur png "all my social accounts, in one place" par hain. **(Cycle 31 mein fix)**
- [x] 794. [Design][IMP] Masla: Analytics card par rang wala platform dot reh gaya tha aur docs dots/connect card kehtay thay, design audit ke baad bhi. Fix: Dot aur us ki CSS gayi, naam hi pehchan hai, docs saaf rows kehtay hain. **(Cycle 31 mein fix)**
- [x] 795. [Docs][IMP] Masla: Shell badalnay par cache purana v30 tha aur test ginati docs mein purani reh jati. Fix: Cache v31 hai, har zinda doc mein test ginati 317 hai. **(Cycle 31 mein fix)**

## Cycle 32 (Agent 32, 2026-12-12)

- [x] 796. [Flows][BUG] Masla: Backend/MCP/CSV caption, comment aur variant ke kinare walay spaces bachata tha lekin tool composer save par unhein kaat deta tha. Fix: Composer asal shakl save karta hai, sirf na-dikhne wala text khali hai, limit bhi asal shakl par hai. **(Cycle 32 mein fix)**
- [x] 797. [Backend][BUG] Masla: Scheduler effective variant trim karke publish/share karta tha aur na-dikhne wali variant asal caption rok sakti thi. Fix: Dikhne wali variant asal shakl mein jati hai, na-dikhne wali par asal caption hai. **(Cycle 32 mein fix)**
- [x] 798. [UX][BUG] Masla: Tool preview, copy aur ginati caption/comment/variant trim karti thi, YouTube title emoji ko UTF-16 par aadha kaat sakta tha. Fix: Preview/copy/ginati asal shakl par hain, title grapheme par kat-ta hai. **(Cycle 32 mein fix)**
- [x] 799. [Flows][BUG] Masla: Outreach note/issue/reply/next action, inbox message/reply aur library content tool form mein trim ho jatay thay. Fix: Dikhne wala text asal shakl mein save hota hai, naam trim waisa hi hai. **(Cycle 32 mein fix)**
- [x] 800. [Backend][BUG] Masla: Client share comment tool aur backend dono jagah trim ho jata tha. Fix: Naam trim hai, comment asal shakl mein save hota hai. **(Cycle 32 mein fix)**
- [x] 801. [UX][BUG] Masla: Website try-it pehla comment trim karke tool ko deti thi aur preview media/comment UTF-16 par kaat-ti thi. Fix: Comment asal shakl mein jata hai, preview grapheme par kat-ti hai. **(Cycle 32 mein fix)**
- [x] 802. [Backend][BUG] Masla: Connect verify par connected:"false" ya success false/"false" connected laga sakta tha. Fix: False-like jawab nakami hai. Asal BulkPublish contract 70 par confirm hoga. **(Cycle 32 mein fix)**
- [x] 803. [Backend][BUG] Masla: Token refresh par ok/connected/success ki false-like shakl naya token ke saath pass ho sakti thi. Fix: Refresh bhi false-like jawab ko nakami manta hai. **(Cycle 32 mein fix)**
- [x] 804. [Backend][BUG] Masla: Publish jawab mein published/posted false ya "false" ho to bhi post published lag sakti thi. Fix: Payload, result aur andar wali shakl mein published/posted false-like nakami hai. **(Cycle 32 mein fix)**
- [x] 805. [Analytics][BUG] Masla: Analytics refresh top-level ya record-level ok/success false wala number bhi save kar deta tha. Fix: Top-level nakami par kuch save nahi, record wali nakami skip aur wajah mein hai. **(Cycle 32 mein fix)**
- [x] 806. [Backend][BUG] Masla: MCP ki 1 MB se bari line ka baqi hisa aglay chunk mein naya message ban sakta tha. Fix: Newline tak poori bari line discard hoti hai, error aik dafa jata hai, agli asal line chalti hai. **(Cycle 32 mein fix)**
- [x] 807. [Backend][BUG] Masla: API/MCP publish queue asal caption dikhati thi halanke publish variant hoti thi, kata text ki asal lambai bhi nahi ati thi. Fix: Queue effective shakl aur text_length deti hai. **(Cycle 32 mein fix)**
- [x] 808. [Flows][BUG] Masla: Sanitize account, workspace, sender, bio/library/media naam ke kinare walay spaces rakhta tha, duplicate aur sync backend se takra sakta tha. Fix: Naam/handle fields trim hain, asal text fields preserve hain. **(Cycle 32 mein fix)**
- [x] 809. [Accessibility][IMP] Masla: Help page par skip link, main id/tabindex, referrer aur CSP form-action baqi pages jaisay nahi thay. Fix: Help page bhi wahi accessible aur mehfooz shakl mein hai. **(Cycle 32 mein fix)**
- [x] 810. [UX][BUG] Masla: Queue/dashboard card aur calendar chip asal caption dikhatay thay, publish honay wali variant nahi. Fix: Card aur calendar effective shakl dikhatay hain. **(Cycle 32 mein fix)**
- [x] 811. [UX][IMP] Masla: Search accent nahi milati thi, cafe likhne par café wala record nahi milta tha. Fix: Tool aur backend search accent fold karti hai. **(Cycle 32 mein fix)**
- [x] 812. [Backend][IMP] Masla: MCP list_posts comment kaat-ti thi lekin comment_length nahi deti thi aur variants bilkul ghayab thay. Fix: comment_length, variants aur variant_lengths atay hain. **(Cycle 32 mein fix)**
- [x] 813. [UX][BUG] Masla: Tool/website avatar initials pehla UTF-16 hisa letay thay, emoji ya combining harf aadha dikh sakta tha. Fix: Initials grapheme par bantay hain. **(Cycle 32 mein fix)**
- [x] 814. [Flows][BUG] Masla: Bulk add aam caption line trim karta tha aur na-dikhne wali line post ban sakti thi. Fix: Aam line asal shakl mein hai, structured line waisi hi hai, na-dikhne wali skip hai. **(Cycle 32 mein fix)**
- [x] 815. [Flows][BUG] Masla: CSV mein asal '= wala caption wapis import par apostrophe kho deta tha. Fix: Export aisi shakl par bhi hifazati apostrophe lagata hai, roundtrip asal rehta hai. **(Cycle 32 mein fix)**

## Cycle 33 — gehra dobara review (816–835)

- [x] 816. BUG: Provider ka ok:"failed"/"no"/0 ya
  published:"no" kamyabi samjha jata tha — nakami wala jawab
  publish/connect/refresh/analytics par post/connected/save kar
  deta tha. Ab ye har shakl nakami hai, har rastay par.
  **(Cycle 33 mein fix)**
- [x] 817. BUG: Tag harf (U+E0000 wale) aur format harf
  (U+206A, U+FFF0 wale) dikhne wala text ginay jatay thay —
  sirf invisible caption save ho jati thi. Ab ye har jagah
  mana hain aur visible nahi ginay jatay.
  **(Cycle 33 mein fix)**
- [x] 818. BUG: Search straße ko strasse, øya ko oya, æther ko
  aether se nahi milati thi, aur sirf combining nishan wali
  search saari list de deti thi. Ab khaas harf miltay hain aur
  khali search kuch nahi deti. **(Cycle 33 mein fix)**
- [x] 819. BUG: Grapheme katai pehle 16 guna lambai kaat-ti thi,
  16 se zyada nishan wala aik harf aadha kat jata tha. Ab katai
  lazy hai, poora cluster hamesha rehta hai, tool/website/
  backend/MCP/scheduler sab par. **(Cycle 33 mein fix)**
- [x] 820. BUG: Café wala password NFC mein set karne par NFD
  shakl se login nahi hota tha, aur reset CLI kamzor thi
  (extra arg, control harf, lambai). Ab dono shaklain chalti
  hain, purana hash bhi, aur CLI API jaisi sakht hai.
  **(Cycle 33 mein fix)**
- [x] 821. BUG: Variant/history mein hazaaron combining nishan
  raw lambai ki had baghair save ho jatay thay, aur history:""
  mana thi jabke variants:"" chalti thi. Ab raw had hai aur
  khali history khali list hai. **(Cycle 33 mein fix)**
- [x] 822. BUG: Analytics CSV mein account "'=1+1" formula ban
  sakta tha, apostrophe wali shakl band nahi thi. Ab formula
  har shakl mein band hai. **(Cycle 33 mein fix)**
- [x] 823. BUG: Audit list mein workspace.renamed aur team.left
  raw English naam se atay thay, Roman Urdu label nahi tha.
  Ab dono ka label hai. **(Cycle 33 mein fix)**
- [x] 824. BUG: .env loader double-quote ke \n/\" escape aur
  kai lines wali value (private key) nahi samajhta tha, secret
  adhoora load hota tha. Ab escape asal harf bantay hain aur
  multiline value poori ati hai. **(Cycle 33 mein fix)**
- [x] 825. BUG: JWT mein mustaqbil ka iat, float exp, ghalat
  typ aur bari tv wali shakl bhi chal jati thi agar signature
  sahi ho. Ab token ki shakl sakht check hoti hai.
  **(Cycle 33 mein fix)**
- [x] 826. BUG: Sirf tareekh wali token expiry (2026-12-20) us
  din subah hi expire samjhi jati thi, reconnect jaldi mangta
  tha. Ab expiry us din ke akhir tak hai.
  **(Cycle 33 mein fix)**
- [x] 827. IMP: Refresh round mein hazaaron account aik saath
  refresh hotay thay, scheduler ghanton ruk sakta tha. Ab aik
  round mein 50, sab se pehle expire honay walay pehle.
  **(Cycle 33 mein fix)**
- [x] 828. BUG: MCP fractional id (1.5) bhi chal jati thi aur
  list_inbox 200 message ka poora text jawab mein deta tha.
  Ab id integer/string/null hi hai aur inbox kata hua asal
  lambai ke saath ata hai. **(Cycle 33 mein fix)**
- [x] 829. IMP: Queue 5,000 post ke card aik saath banati thi,
  mobile sust ho jata tha. Ab pehli 200 dikhti hain, "Aur 200
  dikhao" hai, ginati aur selection sach rehti hai.
  **(Cycle 33 mein fix)**
- [x] 830. IMP: Sync ki ghaltiyon wala jawab 35,000 errors tak
  ja sakta tha. Ab pehli 100 aur kul ginati ati hai.
  **(Cycle 33 mein fix)**
- [x] 831. BUG: Account delete par email substring se rate
  limit urti thi — a@x.com delete karne par aa@x.com ki limit
  bhi ur jati thi. Ab sirf exact email wali key urti hai.
  **(Cycle 33 mein fix)**
- [x] 832. BUG: Date hisaab saal 9999 ke baad +010000 wali
  kharab tareekh banata tha aur 0099 jaisay saal par bhi
  ghalat tha. Ab addDaysISO sahi hai, had se bahar copy nahi
  banti aur baat saaf kahi jati hai. **(Cycle 33 mein fix)**
- [x] 833. IMP: Website ke demo tabs par ArrowUp/Down nahi
  chalta tha aur price walay button keyboard se nahi chaltay
  thay. Ab arrow/Home/End sab chalta hai.
  **(Cycle 33 mein fix)**
- [x] 834. BUG: Connect verify par provider ka ok:"true" mana
  tha, baqi raston se ulta. Ab ok:true/1/"true" aur
  connected:"true" tasdeeq hai, nakami wali shakl phir bhi
  rukti hai. **(Cycle 33 mein fix)**
- [x] 835. IMP: Docs/cache/test ginati purani thi. Cache v33
  hai aur docs mein tests 331 hain. **(Cycle 33 mein fix)**

## Cycle 34 — gehra dobara review (836–855)

- [x] 836. BUG: JWT mein crit extension, mustaqbil ka nbf,
  negative iat aur 100 saal ki muddat bhi chal jati thi agar
  signature sahi ho. Ab ye shaklain mana hain, asal 24 ghantay
  wala token waisa hi chalta hai. **(Cycle 34 mein fix)**
- [x] 837. BUG: Provider ka plain text "Publish failed",
  "Unable to publish", "Not published yet" aur content array
  wali failed shakl kamyabi mani jati thi, jabke ok:1,
  published:true aur status:published akelay nakami thay. Ab
  saaf nakami nakami hai aur saaf kamyabi tasdeeq hai. Asal
  BulkPublish contract phir bhi 70 par confirm hoga.
  **(Cycle 34 mein fix)**
- [x] 838. BUG: Sirf word joiner/ZWJ wala na-dikhne wala
  password register ho jata tha. Ab naya password dikhne walay
  text ke saath banta hai, API aur reset CLI dono par. Purana
  aisa password login par chalta rehta hai.
  **(Cycle 34 mein fix)**
- [x] 839. BUG: Analytics mein purana account " @Pixel " aur
  "pixel" do alag card ban kar kul followers do dafa ginta
  tha, growth bhi nahi ata tha. Ab backend aur tool dono
  account milan trim karke karte hain. **(Cycle 34 mein fix)**
- [x] 840. BUG: Search ligature ﬁ ko file, Greek ς ko σ aur
  U+036F se bahar walay combining nishan wali shakl nahi
  milati thi, sirf nishan wali search bhi asal lagti thi. Ab
  ye shaklain milti hain aur sirf nishan wali search khali
  hai, backend aur tool dono par. **(Cycle 34 mein fix)**
- [x] 841. BUG: Brand mein example.com/page likhne par tool
  wahi link wali shakl save kar deta tha, phir poora sync
  server par gir jata tha. Ab link wali shakl add hi nahi
  hoti, saaf baat ati hai, "A/B Studio" jaisa naam chalta hai.
  **(Cycle 34 mein fix)**
- [x] 842. BUG: Sanitize pehli 5,000 raw rows kaat kar phir
  kharab rows hatata tha, un ke baad wali asal rows ghayab ho
  jati theen. Custom/media poori be-had list scan karte thay.
  Ab scan had mein hai aur pehle valid 5,000 rehte hain, notes
  aur connected par bhi yahi usool hai.
  **(Cycle 34 mein fix)**
- [x] 843. BUG: Queue date grouping mein pehli 200 group
  tartib se pehle kat jati theen, aik din beech mein kat kar
  header do dafa aa sakta tha. Ab shown list group tartib ke
  baad banti hai. **(Cycle 34 mein fix)**
- [x] 844. BUG: Bulk add duplicate jaanch date/account nahi
  dekhti thi, wahi caption doosri date par ruk jata tha, aur
  entries ki had nahi thi. Ab duplicate date/account samait
  hai, queue 5,000 had saaf kahi jati hai.
  **(Cycle 34 mein fix)**
- [x] 845. BUG: Composer mein draft/review ka pehla comment
  5,000 se lamba save ho jata tha, phir poora sync girta tha.
  Ab asal 5,000 had har status par hai, platform had ready/
  posted par waisi hi hai. **(Cycle 34 mein fix)**
- [x] 846. IMP: MCP create/update ka jawab poora 70,000 wala
  caption deta tha aur list sort har muqablay mein due waqt
  dobara ginta tha. Ab jawab list jaisa kata hua asal lambai
  ke saath hai aur due waqt aik dafa gina jata hai.
  **(Cycle 34 mein fix)**
- [x] 847. BUG: Refresh jaanch mustaqbil ke last_checked_at
  par atak jati thi, expiry se pehle refresh ruk jata tha. Ab
  mustaqbil wali checked tareekh refresh nahi rokti.
  **(Cycle 34 mein fix)**
- [x] 848. BUG: .env loader single-quote wali kai lines ki
  value adhoori load karta tha. Ab single-quote multiline
  poori ati hai, escape waisa hi rehta hai.
  **(Cycle 34 mein fix)**
- [x] 849. BUG: Offline website baghair slash (website) par
  404 shell khulta tha aur range jawab cache mein ja kar
  reject ho sakta tha. Ab website wala rasta website kholta
  hai, range jawab cache nahi hota aur cache girne par jawab
  nahi rukta. **(Cycle 34 mein fix)**
- [x] 850. IMP: Website try-it mein bara media/comment har
  keystroke par poora gina jata tha aur URL/email ke andar
  wala # aur #123 hashtag ban jata tha. Ab ginati had par
  rukti hai aur sirf asal hashtag rang pakarta hai.
  **(Cycle 34 mein fix)**
- [x] 851. BUG: Fractional expires_in (0.5) kat kar guzri hui
  expiry ban jata tha, sirf @/ZWJ wali provider pehchan aur
  nested scopes bhi chal jatay thay. Ab expiry aglay second
  par round hoti hai aur kharab pehchan/scopes mana hain.
  **(Cycle 34 mein fix)**
- [x] 852. BUG: Share approve pehle se ready post par puranay
  approver ka record badal deta tha. Ab client ka faisla
  comment mein record rehta hai, purana approved_by waisa hi
  rehta hai. **(Cycle 34 mein fix)**
- [x] 853. IMP: Outreach, inbox, bio aur library 5,000 card
  aik saath banatay thay aur add par had nahi thi, reload par
  aakhri record chup chaap ur sakta tha. Ab pehli 200 dikhti
  hain ginati ke saath aur add par 5,000 had saaf hai.
  **(Cycle 34 mein fix)**
- [x] 854. BUG: CSV mein "' =x" jaisi shakl export ke baad
  wapis import par extra apostrophe le ati thi. Ab guard wala
  apostrophe hi utarta hai, asal caption waisa hi wapis ata
  hai. **(Cycle 34 mein fix)**
- [x] 855. IMP: Docs/cache/test ginati purani thi. Cache v34
  hai aur docs mein tests 338 hain. **(Cycle 34 mein fix)**

## Cycle 35 — gehra dobara review (856–875)

- [x] 856. BUG: Tool preview mein URL/email ke andar wala #
  aur #123 hashtag rang pakar leta tha, website wala fix tool
  mein reh gaya tha aur website lookbehind puranay Safari par
  poori script gira sakta tha. Ab dono jagah sirf asal hashtag
  rang pakarta hai, lookbehind bhi nahi hai.
  **(Cycle 35 mein fix)**
- [x] 857. IMP: Search fullwidth ＡＢＣ, circled ①, Roman Ⅷ,
  x² aur µ wali shaklain aam abc/1/viii/x2/μ se nahi milati
  thi. Ab backend aur tool dono compatibility shaklain bhi
  milatay hain, sirf nishan wali search khali rehti hai.
  **(Cycle 35 mein fix)**
- [x] 858. BUG: Account delete par audit mein email ka hissa
  badalta tha, a@x.com delete honay par aa@x.com wali entry
  bhi bigar jati thi. Ab sirf poori email wali jagah badalti
  hai, doosray banday ka record waisa hi rehta hai.
  **(Cycle 35 mein fix)**
- [x] 859. BUG: .env mein "abc\\" wali value par loader band
  quote pehchanta nahi tha aur agli line bhi value mein kha
  jata tha. Ab escaped backslash gin kar asal band quote
  pehchanta hai, agli line apni jagah rehti hai.
  **(Cycle 35 mein fix)**
- [x] 860. BUG: JWT ke akhir mein = padding laga kar ya
  signature ke aakhri harf ke fazool bits badal kar wahi
  token doosri shakl mein chal jata tha. Ab teeno hissay asal
  shakl mein honay chahiyein, warna token mana hai.
  **(Cycle 35 mein fix)**
- [x] 861. BUG: Encryption key ke aakhri harf ke fazool bits
  badalne se wahi 32 bytes wali key doosri likhi shakl mein
  chal jati thi. Ab key asal shakl mein hi chalti hai, hex,
  base64 aur base64url teeno waisay hi chaltay hain.
  **(Cycle 35 mein fix)**
- [x] 862. BUG: Provider ka plain text "Not posted yet",
  "Publish unsuccessful", "Post rejected", "Account
  disconnected" aur "not complete" kamyabi mana jata tha. Ab
  ye saaf nakami hai. Asal BulkPublish contract phir bhi 70
  par confirm hoga. **(Cycle 35 mein fix)**
- [x] 863. BUG: Provider verify mein connected:1, sirf
  success:true ya sirf status:connected wali tasdeeq nahi
  chalti thi, publish wali shaklon se ulta tha. Ab verify par
  bhi wahi tasdeeq chalti hai, nakami wali shakl phir bhi
  rukti hai. **(Cycle 35 mein fix)**
- [x] 864. BUG: MCP add_outreach ka jawab status_dates ko
  JSON string mein deta tha jabke list_outreach object deta
  tha. Ab add ka jawab bhi list jaisa object deta hai.
  **(Cycle 35 mein fix)**
- [x] 865. IMP: Website par har naya node anay par poora
  parent/document dobara scan hota tha, try-it preview ke har
  keystroke par mobile sust ho sakta tha. Ab sirf naya node
  aur us ke andar wala hissa dekha jata hai.
  **(Cycle 35 mein fix)**
- [x] 866. IMP: Sync duplicate jaanch har row par poori list
  dobara ghumti thi, 5,000 rows par sust ho jati thi. Ab
  outreach/library/bio/analytics ki jaanch aik index se hoti
  hai, analytics mein aakhri record waisa hi jeet-ta hai.
  **(Cycle 35 mein fix)**
- [x] 867. IMP: CSV export UTF-8 BOM ke baghair jata tha,
  Urdu/Arabic text Excel mein bigra hua dikh sakta tha. Ab
  tool aur backend dono ki CSV BOM se shuru hoti hai, import
  waisa hi parhta hai. **(Cycle 35 mein fix)**
- [x] 868. BUG: Space wala page naam (Pixel 2 Tech) backend
  asal account manta tha lekin tool add/edit par rok deta
  tha, reload par account ghayab ho sakta tha. Ab tool bhi
  space wala naam manta hai, link/?/# wali shakl phir bhi
  mana hai. **(Cycle 35 mein fix)**
- [x] 869. BUG: Account delete par notes dobara number
  hotay thay aur ghair-number wali note key chup chaap ur
  jati thi. Ab sirf number wali keys shift hoti hain, baqi
  notes waisay hi rehtay hain. **(Cycle 35 mein fix)**
- [x] 870. BUG: CORS preflight par ijazat na honay wali
  origin ko bhi 204 milta tha, jawab gumrah-kun tha. Ab
  ijazat na ho to saaf 403 hai, ijazat wali origin par 204
  waisa hi hai. **(Cycle 35 mein fix)**
- [x] 871. BUG: Rate limit mein object/array email sab aik
  hi bucket mein girti thi, alag kharab requests aik doosray
  ki limit kha jati theen. Ab sirf asal text email par alag
  limit lagti hai. **(Cycle 35 mein fix)**
- [x] 872. BUG: 5,000 records ki had tool/sync par thi lekin
  API/MCP se 5,001st record ban jata tha, phir pull mein kat
  kar agla sync usay ura deta tha. Tool par bhi nayi post/
  copy/cross-post had se aagay ja sakti thi. Ab har jagah
  had saaf hai, purana record update hota rehta hai.
  **(Cycle 35 mein fix)**
- [x] 873. BUG: Reset CLI bohat lambi pipe poori memory mein
  parhta tha aur lamba password poora segment karta tha. Ab
  pehli line had tak parhta hai aur 129 gin kar mana kar
  deta hai, asal password waisa hi chalta hai.
  **(Cycle 35 mein fix)**
- [x] 874. IMP: Queue search har post ke har field ko alag
  fold karti thi, 5,000 posts par sust thi. Ab har post aik
  dafa fold hoti hai, account wali jaanch waisi hi hai.
  **(Cycle 35 mein fix)**
- [x] 875. IMP: Docs/cache/test ginati purani thi. Cache v35
  hai aur docs mein tests 348 hain. **(Cycle 35 mein fix)**

## Cycle 36 — gehra dobara review (876–895)

- [x] 876. BUG: Website try-it par bohat bara first comment
  poora segment hota tha, submit par page freeze ho sakta tha.
  Ab raw lambai pehle rok deti hai. **(Cycle 36 mein fix)**
- [x] 877. BUG: Website caption/comment mein control/bidi harf
  tool tak ja kar sync gira deta tha. Ab website par hi saaf
  rukta hai. **(Cycle 36 mein fix)**
- [x] 878. BUG: Tool ke composer, bulk, outreach, inbox,
  analytics, bio, library aur note add/edit rastay control/bidi
  harf local save kar lete thay; reload par shakl badalti aur
  sync girta tha. Ab har rasta yahin rokta hai.
  **(Cycle 36 mein fix)**
- [x] 879. BUG: normBrand lamba handle/naam chup chaap kaat kar
  doosra account bana deta tha, aur www. wala domain brand ban
  jata tha. Ab had se bara ya www. wala saaf rukta hai.
  **(Cycle 36 mein fix)**
- [x] 880. BUG: 5,000 posts walay workspace mein personal post
  PUT se move karne par ginati 5,001 ho jati thi; had sirf
  bananay par thi. Ab move par bhi had hai.
  **(Cycle 36 mein fix)**
- [x] 881. BUG: Max sort_order 100,000,000 ho to API, MCP,
  scheduler recycle aur tool nayi post ko had se aagay order
  de dete thay, baad wala sync/pull girta tha. Ab order har
  jagah had par rukta hai. **(Cycle 36 mein fix)**
- [x] 882. BUG: Sync mein order 200,000,000 bhejne par poora
  sync 400 se ruk jata tha; tool cap karta tha, backend nahi.
  Ab backend bhi cap karta hai. **(Cycle 36 mein fix)**
- [x] 883. IMP: Share, verify, reset aur invite token ke
  kinare walay copy-paste spaces sahi token ko bhi mana kar
  dete thay. Ab token trim hota hai. **(Cycle 36 mein fix)**
- [x] 884. BUG: Change-password par wahi purana password
  "naya" ban jata tha, saaray session band ho jatay thay aur
  badla kuch nahi hota tha. Ab same password mana hai.
  **(Cycle 36 mein fix)**
- [x] 885. IMP: Maloom rastay par ghalat method (maslan PATCH
  /api/posts) 404 deta tha. Ab 405 aur Allow header milta hai,
  anjaan rasta 404 hi hai. **(Cycle 36 mein fix)**
- [x] 886. BUG: Library media link kinare walay spaces samait
  save ho jata tha. Ab asal href shakl save hoti hai, baqi URL
  fields ki tarah. **(Cycle 36 mein fix)**
- [x] 887. BUG: www.example.com brand/account aur a:b jaisa
  colon handle save ho jata tha; dot wala asal handle
  (@candybra.store) aur space wala page naam chalta rehta hai.
  Backend, MCP, connect aur tool par aik jaisa rule hai.
  **(Cycle 36 mein fix)**
- [x] 888. IMP: Pehli visit par system light theme ho tab bhi
  default dark ata tha. Ab save shuda pasand jeet-ti hai, warna
  system ki light pasand ka ehtaram hai.
  **(Cycle 36 mein fix)**
- [x] 889. BUG: Media file parhi na jaye to khamoshi rehti thi
  aur SVG file bhi lag jati thi. Ab error saaf dikhta hai aur
  SVG mana hai. **(Cycle 36 mein fix)**
- [x] 890. IMP: Command palette har keystroke par 5,000 label
  dobara fold karti thi. Ab folded text cache mein aik dafa
  banta hai. **(Cycle 36 mein fix)**
- [x] 891. BUG: Analytics refresh record aik aik karke save
  karta tha; beech mein ghalti par adhoora data reh jata aur
  async throw server gira deta tha. Ab poora refresh aik
  transaction hai aur ghalti par saaf 500 ke saath rollback
  hota hai, kuch save nahi hota. **(Cycle 36 mein fix)**
- [x] 892. BUG: Sync mein aik jaisi natural pehchan wali do
  posts hon aur bilkul wahi shakl na mile to pehli row se
  id/history/share pehchan badal jati thi. Ab sab se qareebi
  row (time/comment/status tafseel) milti hai.
  **(Cycle 36 mein fix)**
- [x] 893. BUG: CSV mein | se shuru honay wali value
  spreadsheet formula ban sakti thi; tool, backend aur wapis
  import teeno par rok hai. **(Cycle 36 mein fix)**
- [x] 894. IMP: Server band honay par keep-alive khali
  connections 10 second latka deti theen aur force-exit DB
  band kiye baghair ho jata tha. Ab khali connection foran
  band hoti hai aur force par bhi DB pehle band hai.
  **(Cycle 36 mein fix)**
- [x] 895. IMP: Docs/cache/test ginati purani thi. Cache v36
  hai aur docs mein tests 360 hain. **(Cycle 36 mein fix)**

## Cycle 37 — gehra dobara review (896–916)

- [x] 896. BUG: Tool mein colon wala handle (`a:b`) account/post
  mein save ho jata tha, backend sync/connect usay rok deta tha.
  Ab tool ka rule backend jaisa hai. **(Cycle 37 mein fix)**
- [x] 897. IMP: Tool ke chhotay platform naam (ig, insta, fb,
  yt, tt, li) backend API, MCP aur connect par nahi chaltay thay.
  Ab teeno jagah wahi naam chaltay hain. **(Cycle 37 mein fix)**
- [x] 898. IMP: Platform naam ke beech zyada space ya tab ho
  (`Google  Business`) to har jagah mana tha. Ab beech wali
  khali jagah aik space ban kar asal platform milta hai, anjaan
  naam phir bhi mana hai. **(Cycle 37 mein fix)**
- [x] 899. BUG: Number ya aik harf walay TLD wali email
  (`e@x.123`, `e@x.c`) register aur invite par ban jati thi.
  Ab asal TLD lazmi hai, punycode chalta hai.
  **(Cycle 37 mein fix)**
- [x] 900. BUG: `__proto__` query unknown-filter jaanch se nikal
  jata tha, kyun ke wo query keys mein ata hi nahi. Ab asal URL
  ke query naam bhi dekhay jatay hain. **(Cycle 37 mein fix)**
- [x] 901. BUG: `a;b`, `a&b`, `a=b`, `a%20b`, `a"b`, `a<b`, `a|b`
  jaisay handle account/brand/connect par save ho jatay thay,
  profile link aur publish milan toot-ta tha. Ab ajeeb
  punctuation mana hai; space wala page naam (Candy & Co,
  Asad's Page, 100% Deals), phone, Mastodon, Reddit aur dot
  wala handle chaltay hain. **(Cycle 37 mein fix)**
- [x] 902. BUG: CORS preflight ghalat method (PATCH) aur anjaan
  rastay par bhi 204 deta tha. Ab sirf asal rastay aur ijazat
  walay method par 204 hai. **(Cycle 37 mein fix)**
- [x] 903. IMP: Status filter baray harf/space par sakht tha
  (`status=DRAFT` par 400), platform filter naram tha. Ab status
  bhi trim/lowercase par milta hai, anjaan status phir bhi 400
  hai. **(Cycle 37 mein fix)**
- [x] 904. BUG: Composer media link jaanch asal href par hoti
  thi lekin save raw shakl mein hota tha, sync par shakl badal
  jati thi. Ab link asal href mein save hota hai, phone photo
  waisi hi rehti hai. **(Cycle 37 mein fix)**
- [x] 905. BUG: Inbox sender par poora link, `@a:b`, sirf `@`
  aur na-dikhne wala naam local save ho jata tha, sync girta
  tha. Account edit aur analytics account par bhi yahi adhoori
  jaanch thi. Ab teeno backend jaisi jaanch par hain.
  **(Cycle 37 mein fix)**
- [x] 906. BUG: Analytics 5,000 had bypass ho sakti thi: usi
  platform/date ka record ho ya purana editing key ho to doosray
  account ka naya record 5,001 ban jata tha. Ab had asal naye
  record par hai, wahi record update hota rehta hai.
  **(Cycle 37 mein fix)**
- [x] 907. BUG: Calendar mahina/hafta offset be-had tha, bohat
  aagay/peeche janay par saal had se bahar aur tareekh kharab
  shakl mein banti thi. Ab offset had mein rehta hai.
  **(Cycle 37 mein fix)**
- [x] 908. IMP: Queue slots save karte waqt ghalat waqt chup
  chaap gir jata tha, success toast phir bhi ata tha. Ab ghalat
  waqt saaf bataya jata hai. **(Cycle 37 mein fix)**
- [x] 909. IMP: Media link duplicate sirf exact string par
  pakra jata tha, trailing slash/host case wali barabar shakl
  duplicate ban jati thi. Ab bio jaisa normalized hisaab hai,
  path ke baray/chhotay harf asal rehtay hain.
  **(Cycle 37 mein fix)**
- [x] 910. BUG: Recycle copy 5,000 had se aagay ja sakti thi
  (post edit, status badalna aur bulk posted, teeno rastay),
  reload par copy kat jati thi. Ab copy had mein hai aur na
  banay to saaf bataya jata hai. **(Cycle 37 mein fix)**
- [x] 911. BUG: CSV mein band na hua quote chup chaap qabool
  hota tha aur space ke baad wala quoted cell comma par toot
  jata tha. Ab band na hua quote poora import rokta hai aur
  space wala quoted cell sahi parhta hai. **(Cycle 37 mein fix)**
- [x] 912. IMP: Backup se ayi backend email baghair jaanch ke
  lag jati thi, kati/kharab email bhi. Ab asal shakl ho tabhi
  lagti hai, warna purani email rehti hai.
  **(Cycle 37 mein fix)**
- [x] 913. IMP: MCP error mein bohat lamba method/tool/argument
  naam poora wapis aa sakta tha. Ab naam had tak kat kar jata
  hai. **(Cycle 37 mein fix)**
- [x] 914. BUG: Tumblr underscore/dot walay handle aur Bluesky
  underscore walay handle par kharab profile link banta tha.
  Ab aisi shakl par Kholo link hi nahi dikhta.
  **(Cycle 37 mein fix)**
- [x] 915. IMP: Website demo mein Tuesday hamesha "today" tha,
  follow-up ginati aur din aapas mein nahi miltay thay, X limit
  wali baat sach se zyada thi aur offer mein currency nahi thi.
  Ab aaj asal din hai aur copy sach hai. **(Cycle 37 mein fix)**
- [x] 916. IMP: Docs/cache/test ginati purani thi. Cache v37
  hai aur docs mein tests 370 hain. **(Cycle 37 mein fix)**

## Cycle 38 — gehra dobara review (917–936)

- [x] 917. BUG: Analytics summary/export par `__proto__` query
  anjaan filter se nikal jata tha, baqi liston par rok thi.
  Ab asal URL ke query naam yahan bhi dekhay jatay hain.
  **(Cycle 38 mein fix)**
- [x] 918. IMP: Platform separator wali shaklein
  (Google-Business, X/Twitter, fb_page, linked-in-page) tool,
  backend, connect, MCP aur provider verify par nahi chalti
  theen. Ab har jagah asal platform banta hai.
  **(Cycle 38 mein fix)**
- [x] 919. IMP: Body enum baray harf/space par ruk jata tha:
  status Draft, post_type Reel, outreach Replied, library
  Hashtag, analytics Manual, inbox NEW. Ab canonical value
  save hoti hai, anjaan value phir bhi mana hai.
  **(Cycle 38 mein fix)**
- [x] 920. IMP: Timezone asia/karachi, america / new york ya
  PKT likhne par post ruk jati thi, MCP/tool/CSV par bhi.
  Ab asal timezone banta hai. **(Cycle 38 mein fix)**
- [x] 921. IMP: Variant key ig ya google-business ho to poori
  post ruk jati thi. Ab asal platform key banti hai, aik hi
  platform do shaklon mein aye to saaf mana hai.
  **(Cycle 38 mein fix)**
- [x] 922. IMP: Waqt 9:00 ya 9:00 PM likhne par backend, MCP,
  tool sanitize aur CSV line ruk jati thi. Ab 09:00 / 21:00
  shakl mein save hota hai. **(Cycle 38 mein fix)**
- [x] 923. IMP: www.example.com/x ya example.com/x paste karne
  par media/bio/library link ruk jata tha, website demo par
  bhi. Ab https wala asal link banta hai, khali aik lafz
  domain nahi banta. **(Cycle 38 mein fix)**
- [x] 924. IMP: Analytics days ALL ya kinare walay space par,
  from/to space par, aur khali-space status/platform/q filter
  par list ruk jati thi. Ab khali filter nahi lagta aur q
  trim ho kar milta hai. **(Cycle 38 mein fix)**
- [x] 925. IMP: Website demo mein follow-up/calendar day ka
  chuna hua haal sirf rang se pata chalta tha, screen reader
  ko nahi. Ab aria-pressed bhi badalta hai.
  **(Cycle 38 mein fix)**
- [x] 926. IMP: Role Editor/Viewer aur provider Upload Post /
  upload_post likhne par invite, role change aur connect ruk
  jata tha. Ab canonical role/provider banta hai.
  **(Cycle 38 mein fix)**
- [x] 927. IMP: Share decision Approve kinare walay space ke
  saath ruk jata tha. Ab canonical decision record hota hai.
  **(Cycle 38 mein fix)**
- [x] 928. IMP: CSV human header (Post Type, First comment,
  Media link), status/post_type/timezone ki aam shaklein aur
  recycle 7 days wali line skip ho jati thi. Ab asal field
  aur canonical value banti hai. **(Cycle 38 mein fix)**
- [x] 929. IMP: Excel wali semicolon/tab CSV aik hi column ban
  kar import nahi hoti thi. Ab pehli line se asal delimiter
  pehchana jata hai, quoted caption nahi toot-ta.
  **(Cycle 38 mein fix)**
- [x] 930. BUG: CSV mein band quote ke baad junk (`"abc"x`)
  chup chaap caption mein ghul jata tha. Ab kharab shakl par
  poora import rukta hai, kuch aadha nahi ata.
  **(Cycle 38 mein fix)**
- [x] 931. IMP: Backup sanitize status/kind/source/statusDates
  ki baray-harf wali shakl ko default bana deta tha (Ready
  draft, Replied sent). Ab canonical value rehti hai.
  **(Cycle 38 mein fix)**
- [x] 932. BUG: MCP bootstrap email par number/aik-harf TLD
  chal jata tha, backend par mana tha. Ab wahi asal TLD
  jaanch hai, punycode chalta hai. **(Cycle 38 mein fix)**
- [x] 933. BUG: CORS preflight maloom rastay ke ghalat method
  (/health par POST) aur anjaan header par bhi 204 deta tha.
  Ab sirf asal route-method aur ijazat walay header par 204
  hai. **(Cycle 38 mein fix)**
- [x] 934. IMP: Bulk line mein 20-12-2026, 20/12/2026,
  20 Dec 2026, date ke saath 9:00 PM, ya platform pehle wali
  tartib nahi chalti thi. Ab ye sab asal schedule banta hai.
  **(Cycle 38 mein fix)**
- [x] 935. IMP: Queue slot 9:00 ya 9:00 PM likhne par ghalat
  waqt keh kar gir jata tha, backup slot bhi. Ab canonical
  waqt save hota hai, asal ghalat waqt saaf bataya jata hai.
  **(Cycle 38 mein fix)**
- [x] 936. IMP: Docs/cache/test ginati purani thi. Cache v38
  hai aur docs mein tests 380 hain. **(Cycle 38 mein fix)**

## Cycle 39 — gehra dobara review (937–956)

- [x] 937. IMP: Tareekh 2026-2-3, 3/2/2026, 3 Feb 2026 ya
  Feb 3, 2026 likhne par backend, MCP, tool backup aur CSV
  ruk jata tha. Ab asal YYYY-MM-DD banti hai, kharab tareekh
  phir bhi mana hai. **(Cycle 39 mein fix)**
- [x] 938. IMP: Waqt 9pm, 9.00, 21h00 ya 21:00:00 likhne par
  post ruk jati thi. Ab 21:00 / 09:00 shakl mein save hota
  hai, backend, MCP, tool aur slots par. **(Cycle 39 mein fix)**
- [x] 939. IMP: Follow-up, Follow-up 2, Bulk Publish, Upload
  Post, hashtags, templates aur short jaisi aam shaklein
  enum par ruk jati theen. Ab canonical value save hoti hai.
  **(Cycle 39 mein fix)**
- [x] 940. IMP: Platform @instagram, instagram.com, x.com ya
  threads.net likhne par tool, backend, connect aur MCP ruk
  jata tha. Ab asal platform banta hai. **(Cycle 39 mein fix)**
- [x] 941. IMP: Timezone UTC+5, GMT+5, Pakistan Time ya
  Asia/Karachi (PKT) likhne par post ruk jati thi. Ab asal
  timezone banta hai. **(Cycle 39 mein fix)**
- [x] 942. IMP: //example.com/x ya example.com:8080/x paste
  karne par media/bio/library link ruk jata tha, website demo
  par bhi. Ab https wala asal link banta hai.
  **(Cycle 39 mein fix)**
- [x] 943. IMP: Bio link mein email ya phone number nahi
  lagta tha, halanke link-in-bio mein ye aam rabta hai. Ab
  mailto/tel shakl mein save hota hai, media link mein nahi.
  **(Cycle 39 mein fix)**
- [x] 944. IMP: Share link ki muddat "7 days", "2 weeks" ya
  "weekly" likhne par backend ruk jata tha, sirf number
  chalta tha. Ab asal din ginati banti hai, had waisi hi hai.
  **(Cycle 39 mein fix)**
- [x] 945. IMP: Recycle "7 days", "weekly", "every 14 days"
  ya "none" likhne par backend/MCP/CSV ruk jata tha. Ab asal
  ginati save hoti hai. **(Cycle 39 mein fix)**
- [x] 946. IMP: Analytics number 1,000 ya 12.5k likhne par
  tool form, CSV result aur backup number ruk/gir jata tha.
  Ab asal poora number banta hai. **(Cycle 39 mein fix)**
- [x] 947. BUG: Composer hashtag ginati #123 aur link walay
  # ko bhi hashtag gin-ti thi, pehlay comment walay hashtag
  gin-ti hi nahi thi. Ab preview jaisa hisaab hai.
  **(Cycle 39 mein fix)**
- [x] 948. IMP: UTM www walay ya markdown walay link par
  nahi lagta tha, band qaus wala link kat jata tha. Ab asal
  link par UTM lagta hai. **(Cycle 39 mein fix)**
- [x] 949. IMP: Backend address baghair https
  (omnisocial.onrender.com), localhost:3000 ya aakhir mein
  /api samait likhne par login ruk jata tha. Ab asal address
  banta hai, host ki tasdeeq waisi hi hai.
  **(Cycle 39 mein fix)**
- [x] 950. IMP: Queue slots 9am 1pm ya 09:00;13:00 likhne
  par waqt gir jata tha. Ab har aam shakl asal slot banti
  hai, 9:00 PM beech se nahi toot-ta. **(Cycle 39 mein fix)**
- [x] 951. IMP: Bulk line mein kal, tomorrow, Monday ya
  semicolon wali tartib nahi chalti thi. Ab asal schedule
  banta hai. **(Cycle 39 mein fix)**
- [x] 952. IMP: CSV mein Scheduled Date, Channel, Image URL,
  Content jaisay doosray tools walay header skip ho jatay
  thay. Ab asal field banta hai. **(Cycle 39 mein fix)**
- [x] 953. BUG: Backup sanitize mein ig wali variant key
  gir jati thi aur media kind hashtag ban jata tha. Ab
  variant asal platform par rehti hai aur media kind mehfooz
  hai. **(Cycle 39 mein fix)**
- [x] 954. IMP: Analytics days 30d ya last 30, aur from/to
  aam tareekh shakl mein likhne par summary ruk jati thi.
  Ab asal muddat/tareekh banti hai. **(Cycle 39 mein fix)**
- [x] 955. BUG: Website demo mein posted wali post anay
  walay din (Saturday) par thi aur calendar par asal tareekh
  nahi dikhti thi. Ab demo ki tareekhein aaj ke hisaab se
  hain. **(Cycle 39 mein fix)**
- [x] 956. IMP: Docs/cache/test ginati purani thi. Cache v39
  hai aur docs mein tests 390 hain. **(Cycle 39 mein fix)**

## Cycle 40 — gehra dobara review, aakhri cycle (957–976)

- [x] 957. BUG: @@handle waisay hi save ho jata tha aur profile
  link (instagram.com/naam) handle ki jagah mana tha, is liye
  connection/post ka milan toot-ta tha. Ab @@ aik @ hai aur
  maloom platform ke profile link se asal handle banta hai,
  backend, MCP, connect, tool backup/CSV/connect par.
  **(Cycle 40 mein fix)**
- [x] 958. IMP: Backend/MCP par number "1,000" ya "12.5k"
  likhne par record ruk jata tha, tool par chalta tha. Ab
  har jagah asal poora number banta hai, aadha number phir
  bhi mana hai. **(Cycle 40 mein fix)**
- [x] 959. IMP: Connected haal yes/no/on/off likhne par
  backend ruk jata tha. Ab canonical 1/0 banta hai.
  **(Cycle 40 mein fix)**
- [x] 960. IMP: Tareekh 3rd Feb 2026 ya Feb 3rd, 2026
  likhne par backend, MCP, tool backup aur CSV ruk jata
  tha. Ab asal YYYY-MM-DD banti hai. **(Cycle 40 mein fix)**
- [x] 961. IMP: Waqt noon ya midnight likhne par post ruk
  jati thi. Ab 12:00 / 00:00 banta hai, backend, MCP, tool
  aur queue slots par. **(Cycle 40 mein fix)**
- [x] 962. IMP: Platform ki jagah profile link
  (https://www.instagram.com/naam) paste karne par tool,
  backend, connect aur MCP ruk jata tha. Ab asal platform
  banta hai. **(Cycle 40 mein fix)**
- [x] 963. IMP: Timezone Asia Karachi ya Karachi, Pakistan
  likhne par post ruk jati thi. Ab asal timezone banta hai,
  Dubai, UAE aur London, UK bhi. **(Cycle 40 mein fix)**
- [x] 964. IMP: Markdown, angle bracket ya quotes wala
  link paste karne par media/bio/library link ruk jata
  tha. Ab asal link nikal kar save hota hai.
  **(Cycle 40 mein fix)**
- [x] 965. IMP: Recycle every week, 2 weeks ya 1 month
  likhne par backend/MCP/CSV ruk jata tha. Ab asal ginati
  save hoti hai. **(Cycle 40 mein fix)**
- [x] 966. IMP: Share link ki muddat 1 month, 24 hours ya
  tomorrow likhne par backend ruk jata tha. Ab asal din
  ginati banti hai, had waisi hi hai. **(Cycle 40 mein fix)**
- [x] 967. IMP: Analytics days week, month, quarter ya
  year likhne par summary ruk jati thi. Ab asal muddat
  (7/30/90/365) banti hai. **(Cycle 40 mein fix)**
- [x] 968. IMP: Pagination limit kinare walay space, +10
  ya 10.0 par, aur MCP limit/id string "50" par ruk jata
  tha. Ab asal ginati banti hai, hex phir bhi mana hai.
  **(Cycle 40 mein fix)**
- [x] 969. IMP: Ready to post, carousel post, manual entry
  aur awaiting review jaisi aam shaklein enum par ruk jati
  theen. Ab canonical value save hoti hai.
  **(Cycle 40 mein fix)**
- [x] 970. IMP: Pipe wali CSV aik hi column ban kar import
  nahi hoti thi, aur caption_text, social_platform,
  scheduled_at walay header skip ho jatay thay. Ab asal
  delimiter aur field banta hai, scheduled_at ka waqt bhi
  lagta hai. **(Cycle 40 mein fix)**
- [x] 971. IMP: Bulk line mein 3rd Feb 2026 noon ya
  Feb 3rd, 2026 wali tartib nahi chalti thi. Ab asal
  schedule banta hai. **(Cycle 40 mein fix)**
- [x] 972. IMP: Queue search mein ig, fb, yt, tt ya li
  likhne par us platform ki posts nahi milti theen. Ab
  chhota naam bhi asal platform se milta hai.
  **(Cycle 40 mein fix)**
- [x] 973. BUG: Website demo ka poora preview live region
  tha, har keystroke par screen reader ko poora caption
  dobara sunaya jata tha. Ab sirf character ginati live
  hai. **(Cycle 40 mein fix)**
- [x] 974. IMP: Website demo mein markdown/angle wala
  media link paste karne par tool nahi khulta tha. Ab
  asal link nikal kar jata hai. **(Cycle 40 mein fix)**
- [x] 975. BUG: Final report ab bhi Cycle 24 ki ginati
  (651 issues, 649 fix), 23 markdown files aur lagbhag
  130 buttons kehta tha, jabke tests 390 thay. Ab asal
  ginati hai: 976 issues, 974 fix, 27 markdown files,
  button wala andaza hata diya hai. **(Cycle 40 mein fix)**
- [x] 976. IMP: Docs/cache/test ginati purani thi. Cache
  v40 hai aur docs mein tests 400 hain.
  **(Cycle 40 mein fix)**

## Ginati (sach wala hisaab)

- Cycle 1: kul 150 — BUG 54, IMP 96. Aspect wise: Design 12, UX 14, Copy 8, AI look 6, Buttons 8, Flows 12, Backend 20, Security 12, SEO 10, Mobile 10, Accessibility 10, Performance 6, Docs 10, Product 12.
- Cycle 2: 12 naye (151–162) — BUG 7, IMP 5. Kul ab 162 — BUG 61, IMP 101.
- Fix hue: Cycle 2 mein 16 (11, 24, 25, 41, 46, 61, 62, 63, 64, 67, 68, 93, 101, 151, 152, 154).
- Cycle 3: 12 naye (163–174) — BUG 5, IMP 7. Kul ab 174 — BUG 66, IMP 108.
- Fix hue: Cycle 3 mein 40 (purani list se 34: 16, 18, 20, 21, 26, 27, 28, 29, 32, 36, 49, 50, 51, 52, 53, 69, 71, 72, 75, 76, 79, 94, 99, 113, 129, 153, 155, 156, 157, 158, 159, 160, 161, 162; naye se 6: 163, 166, 171, 172, 173, 174). Kul fix 56, baqi 118 khulay hain. Aadha kaam 6, 48, 70, 78 aur 89 par hai (upar Cycle 3 section mein sach likha hai).
- Cycle 4: 12 naye (175–186) — BUG 8, IMP 4. Kul ab 186 — BUG 74, IMP 112.
- Fix hue: Cycle 4 mein 45 (purani list se 33: 6, 22, 31, 34, 43, 45, 48, 54, 60, 65, 73, 78, 85, 86, 87, 89, 90, 95, 103, 104, 108, 109, 111, 114, 115, 116, 117, 118, 120, 164, 165, 167, 170; naye se 12: 175–186). Kul fix 101, baqi 85 khulay hain. Aadha kaam sirf 70 par hai (asal BulkPublish test Asad ke account ke baad).- Cycle 5: 12 naye (187–198) — BUG 8, IMP 4. Kul ab 198 — BUG 82, IMP 116.
- Fix hue: Cycle 5 mein 48 (purani list se 36: 2, 3, 7, 8, 9, 12, 19, 59, 77, 80, 81, 83, 84, 88, 92, 96, 105, 110, 119, 121, 122, 125, 126, 127, 130, 131, 132, 133, 134, 135, 136, 137, 138, 145, 168, 169; naye se 12: 187–198). Kul fix 149, baqi 49 khulay hain. Aadha kaam sirf 70 par hai (asal BulkPublish test Asad ke account ke baad).
- Cycle 6: 16 naye (199–214) — BUG 13, IMP 3. Kul ab 214 — BUG 95, IMP 119.
- Fix hue: Cycle 6 mein 53 (purani list se 37: 1, 5, 10, 13, 14, 15, 17, 23, 30, 33, 35, 37, 38, 39, 44, 47, 55, 56, 57, 58, 66, 91, 97, 98, 100, 106, 107, 112, 124, 128, 139, 143, 144, 146, 148, 149, 150; naye se 16: 199–214). Kul fix 202, baqi 12 khulay hain. Aadha kaam 4, 40, 70, 74 aur 147 par hai (upar Cycle 6 section mein sach likha hai).
- Cycle 7: 14 naye (215–228) — BUG 11, IMP 3. Kul ab 228 — BUG 106, IMP 122.
- Fix hue: Cycle 7 mein 22 (purani khuli list se 8: 4, 40, 42, 74, 140, 141, 142, 147; naye se 14: 215–228). Kul fix 224, baqi 4 khulay hain (70, 82, 102, 123). Aadha kaam 70 par hai (asal BulkPublish test Asad ke account ke baad), 74 ka email bhejna AUTH_WEBHOOK_URL lagne par hai.
- Cycle 8: 20 naye (229–248) — BUG 16, IMP 4. Kul ab 248 — BUG 122, IMP 126.
- Fix hue: Cycle 8 mein 22 (purani khuli list se 2: 82, 123; naye se 20: 229–248). Kul fix 246, baqi 2 khulay hain (70, 102). 70 ka asal BulkPublish test Asad ke account ke baad, 102 ka live SEO check Pages on honay ke baad.
- Cycle 9: 25 naye (249–273) — BUG 20, IMP 5. Kul ab 273 — BUG 143, IMP 130 (Cycle 6 wali purani ginati aik se theek ki gayi hai).
- Fix hue: Cycle 9 mein 25 (naye se 25: 249–273). Kul fix 271, baqi 2 khulay hain (70, 102). 70 ka asal BulkPublish test Asad ke account ke baad, 102 ka live SEO check Pages on honay ke baad.
- Cycle 10: 22 naye (274–295) — BUG 19, IMP 3. Kul ab 295 — BUG 162, IMP 133.
- Fix hue: Cycle 10 mein 22 (naye se 22: 274–295). Kul fix 293, baqi 2 khulay hain (70, 102). 70 ka asal BulkPublish test Asad ke account ke baad, 102 ka live SEO check Pages on honay ke baad.
- Cycle 11: 26 naye (296–321) — BUG 25, IMP 1. Kul ab 321 — BUG 187, IMP 134.
- Fix hue: Cycle 11 mein 26 (naye se 26: 296–321). Kul fix 319, baqi 2 khulay hain (70, 102). 70 ka asal BulkPublish test Asad ke account ke baad, 102 ka live SEO check Pages on honay ke baad.
- Cycle 12: 24 naye (322–345) — BUG 22, IMP 2. Kul ab 345 — BUG 209, IMP 136.
- Fix hue: Cycle 12 mein 24 (naye se 24: 322–345). Kul fix 343, baqi 2 khulay hain (70, 102). 70 ka asal BulkPublish test Asad ke account ke baad, 102 ka live SEO check Pages on honay ke baad.
- Cycle 13: 26 naye (346–371) — BUG 22, IMP 4. Kul ab 371 — BUG 231, IMP 140.
- Fix hue: Cycle 13 mein 26 (naye se 26: 346–371). Kul fix 369, baqi 2 khulay hain (70, 102). 70 ka asal BulkPublish test Asad ke account ke baad, 102 ka live SEO check Pages on honay ke baad.
- Cycle 14: 26 naye (372–397) — BUG 22, IMP 4. Kul ab 397 — BUG 253, IMP 144.
- Fix hue: Cycle 14 mein 26 (naye se 26: 372–397). Kul fix 395, baqi 2 khulay hain (70, 102). 70 ka asal BulkPublish test Asad ke account ke baad, 102 ka live SEO check Pages on honay ke baad.
- Cycle 15: 26 naye (398–423) — BUG 20, IMP 6. Kul ab 423 — BUG 273, IMP 150.
- Fix hue: Cycle 15 mein 26 (naye se 26: 398–423). Kul fix 421, baqi 2 khulay hain (70, 102). 70 ka asal BulkPublish test Asad ke account ke baad, 102 ka live SEO check Pages on honay ke baad.
- Cycle 16: 26 naye (424–449) — BUG 22, IMP 4. Kul ab 449 — BUG 295, IMP 154.
- Fix hue: Cycle 16 mein 26 (naye se 26: 424–449). Kul fix 447, baqi 2 khulay hain (70, 102). 70 ka asal BulkPublish test Asad ke account ke baad, 102 ka live SEO check Pages on honay ke baad.
- Cycle 17: 27 naye (450–476) — BUG 22, IMP 5. Kul ab 476 — BUG 317, IMP 159.
- Fix hue: Cycle 17 mein 27 (naye se 27: 450–476). Kul fix 474, baqi 2 khulay hain (70, 102). 70 ka asal BulkPublish test Asad ke account ke baad, 102 ka live SEO check Pages on honay ke baad.
- Cycle 18: 24 naye (477–500) — BUG 20, IMP 4. Kul ab 500 — BUG 337, IMP 163.
- Fix hue: Cycle 18 mein 24 (naye se 24: 477–500). Kul fix 498, baqi 2 khulay hain (70, 102). 70 ka asal BulkPublish test Asad ke account ke baad, 102 ka live SEO check Pages on honay ke baad.
- Cycle 19: 24 naye (501–524) — BUG 21, IMP 3. Kul ab 524 — BUG 358, IMP 166.
- Fix hue: Cycle 19 mein 24 (naye se 24: 501–524). Kul fix 522, baqi 2 khulay hain (70, 102). 70 ka asal BulkPublish test Asad ke account ke baad, 102 ka live SEO check Pages on honay ke baad.
- Cycle 20: 24 naye (525–548) — BUG 20, IMP 4. Kul ab 548 — BUG 378, IMP 170.
- Fix hue: Cycle 20 mein 24 (naye se 24: 525–548). Kul fix 546, baqi 2 khulay hain (70, 102). 70 ka asal BulkPublish test Asad ke account ke baad, 102 ka live SEO check Pages on honay ke baad.
- Cycle 21: 24 naye (549–572) — BUG 21, IMP 3. Kul ab 572 — BUG 399, IMP 173.
- Fix hue: Cycle 21 mein 24 (naye se 24: 549–572). Kul fix 570, baqi 2 khulay hain (70, 102). 70 ka asal BulkPublish test Asad ke account ke baad, 102 ka live SEO check Pages on honay ke baad.
- Cycle 22: 24 naye (573–596) — BUG 19, IMP 5. Kul ab 596 — BUG 418, IMP 178.
- Fix hue: Cycle 22 mein 24 (naye se 24: 573–596). Kul fix 594, baqi 2 khulay hain (70, 102). 70 ka asal BulkPublish test Asad ke account ke baad, 102 ka live SEO check Pages on honay ke baad.
- Cycle 23: 29 naye (597–625) — BUG 26, IMP 3. Kul ab 625 — BUG 444, IMP 181.
- Fix hue: Cycle 23 mein 29 (naye se 29: 597–625). Kul fix 623, baqi 2 khulay hain (70, 102). 70 ka asal BulkPublish test Asad ke account ke baad, 102 ka live SEO check Pages on honay ke baad.
- Cycle 24: 26 naye (626–651) — BUG 22, IMP 4. Kul ab 651 — BUG 466, IMP 185.
- Fix hue: Cycle 24 mein 26 (naye se 26: 626–651). Kul fix 649, baqi 2 khulay hain (70, 102). 70 ka asal BulkPublish test Asad ke account ke baad, 102 ka live SEO check Pages on honay ke baad.
- Cycle 25: 20 naye (652–671) — BUG 17, IMP 3. Kul ab 671 — BUG 483, IMP 188.
- Fix hue: Cycle 25 mein 20 (naye se 20: 652–671). Kul fix 669, baqi 2 khulay hain (70, 102). 70 ka asal BulkPublish test Asad ke account ke baad, 102 ka live SEO check Pages on honay ke baad.
- Cycle 26: 20 naye (672–691) — BUG 12, IMP 8. Kul ab 691 — BUG 495, IMP 196.
- Fix hue: Cycle 26 mein 20 (naye se 20: 672–691). Kul fix 689, baqi 2 khulay hain (70, 102). 70 ka asal BulkPublish test Asad ke account ke baad, 102 ka live SEO check Pages on honay ke baad.
- Cycle 27: 20 naye (692–711) — BUG 17, IMP 3. Kul ab 711 — BUG 512, IMP 199.
- Fix hue: Cycle 27 mein 20 (naye se 20: 692–711). Kul fix 709, baqi 2 khulay hain (70, 102). 70 ka asal BulkPublish test Asad ke account ke baad, 102 ka live SEO check Pages on honay ke baad.
- Cycle 28: 20 naye (712–731) — BUG 17, IMP 3. Kul ab 731 — BUG 529, IMP 202.
- Fix hue: Cycle 28 mein 20 (naye se 20: 712–731). Kul fix 729, baqi 2 khulay hain (70, 102). 70 ka asal BulkPublish test Asad ke account ke baad, 102 ka live SEO check Pages on honay ke baad.
- Cycle 29: 21 naye (732–752) — BUG 20, IMP 1. Kul ab 752 — BUG 549, IMP 203.
- Fix hue: Cycle 29 mein 21 (naye se 21: 732–752). Kul fix 750, baqi 2 khulay hain (70, 102). 70 ka asal BulkPublish test Asad ke account ke baad, 102 ka live SEO check Pages on honay ke baad.
- Cycle 30: 20 naye (753–772) — BUG 12, IMP 8. Kul ab 772 — BUG 561, IMP 211.
- Fix hue: Cycle 30 mein 20 (naye se 20: 753–772). Kul fix 770, baqi 2 khulay hain (70, 102). 70 ka asal BulkPublish test Asad ke account ke baad, 102 ka live SEO check Pages on honay ke baad.
- Cycle 31: 23 naye (773–795) — BUG 16, IMP 7. Kul ab 795 — BUG 577, IMP 218.
- Fix hue: Cycle 31 mein 23 (naye se 23: 773–795). Kul fix 793, baqi 2 khulay hain (70, 102). 70 ka asal BulkPublish test Asad ke account ke baad, 102 ka live SEO check Pages on honay ke baad.
- Cycle 32: 20 naye (796–815) — BUG 17, IMP 3. Kul ab 815 — BUG 594, IMP 221.
- Fix hue: Cycle 32 mein 20 (naye se 20: 796–815). Kul fix 813, baqi 2 khulay hain (70, 102). 70 ka asal BulkPublish test Asad ke account ke baad, 102 ka live SEO check Pages on honay ke baad.
- Cycle 33: 20 naye (816–835) — BUG 15, IMP 5. Kul ab 835 — BUG 609, IMP 226.
- Fix hue: Cycle 33 mein 20 (naye se 20: 816–835). Kul fix 833, baqi 2 khulay hain (70, 102). 70 ka asal BulkPublish test Asad ke account ke baad, 102 ka live SEO check Pages on honay ke baad.
- Cycle 34: 20 naye (836–855) — BUG 16, IMP 4. Kul ab 855 — BUG 625, IMP 230.
- Fix hue: Cycle 34 mein 20 (naye se 20: 836–855). Kul fix 853, baqi 2 khulay hain (70, 102). 70 ka asal BulkPublish test Asad ke account ke baad, 102 ka live SEO check Pages on honay ke baad.
- Cycle 35: 20 naye (856–875) — BUG 14, IMP 6. Kul ab 875 — BUG 639, IMP 236.
- Fix hue: Cycle 35 mein 20 (naye se 20: 856–875). Kul fix 873, baqi 2 khulay hain (70, 102). 70 ka asal BulkPublish test Asad ke account ke baad, 102 ka live SEO check Pages on honay ke baad.
- Cycle 36: 20 naye (876–895) — BUG 14, IMP 6. Kul ab 895 — BUG 653, IMP 242.
- Fix hue: Cycle 36 mein 20 (naye se 20: 876–895). Kul fix 893, baqi 2 khulay hain (70, 102). 70 ka asal BulkPublish test Asad ke account ke baad, 102 ka live SEO check Pages on honay ke baad.
- Cycle 37: 21 naye (896–916) — BUG 12, IMP 9. Kul ab 916 — BUG 665, IMP 251.
- Fix hue: Cycle 37 mein 21 (naye se 21: 896–916). Kul fix 914, baqi 2 khulay hain (70, 102). 70 ka asal BulkPublish test Asad ke account ke baad, 102 ka live SEO check Pages on honay ke baad.
- Cycle 38: 20 naye (917–936) — BUG 4, IMP 16. Kul ab 936 — BUG 669, IMP 267.
- Fix hue: Cycle 38 mein 20 (naye se 20: 917–936). Kul fix 934, baqi 2 khulay hain (70, 102). 70 ka asal BulkPublish test Asad ke account ke baad, 102 ka live SEO check Pages on honay ke baad.
- Cycle 39: 20 naye (937–956) — BUG 3, IMP 17. Kul ab 956 — BUG 672, IMP 284.
- Fix hue: Cycle 39 mein 20 (naye se 20: 937–956). Kul fix 954, baqi 2 khulay hain (70, 102). 70 ka asal BulkPublish test Asad ke account ke baad, 102 ka live SEO check Pages on honay ke baad.
- Cycle 40: 20 naye (957–976) — BUG 3, IMP 17. Kul ab 976 — BUG 675, IMP 301.
- Fix hue: Cycle 40 mein 20 (naye se 20: 957–976). Kul fix 974, baqi 2 khulay hain (70, 102). 70 ka asal BulkPublish test Asad ke account ke baad, 102 ka live SEO check Pages on honay ke baad.

## Final summary — 40 cycles ka hisaab (2026-12-12)

- Kul issues: **976** — BUG 675, IMP 301.
- Fix hue: **974**. Khulay sirf **2** hain, dono code se band
  nahi hotay: 70 asal BulkPublish publish test (Asad ka
  account connect honay ke baad) aur 102 live SEO check
  (GitHub Pages on honay ke baad). Dono tick nahi kiye gaye.
- Cycle 1 mein 150 issues thay (design, UX, copy, AI look,
  buttons, flows, backend, security, SEO, mobile,
  accessibility, performance, docs, product). Cycle 2–8 mein
  purani list ke saath naye mil kar kul 248 hue aur khulay
  sirf 70/102 reh gaye. Cycle 9–40 mein har cycle gehra
  dobara review hua: har dafa naye asal maslay niklay aur
  usi cycle mein fix hue, kul 976 tak.
- Platform ab: tool Roman Urdu (10 sections, 19 platform
  types, 22 account rows, live preview har platform ka,
  queue/calendar/bulk/recycle, outreach, inbox, analytics,
  connect, team roles, library, backup/CSV), website
  English (demo, try-it preview, pricing muqabla, FAQ,
  SEO schema/sitemap/robots/llms.txt, privacy/terms/help/404),
  backend (70 endpoints, auth, scheduler publish queue,
  encrypted connection tokens, workspaces/team, share link,
  analytics API + CSV), apna MCP server (14 tools).
- Tests: **400/400 pass** (npm test). Cache **v40**.
  JS syntax saari files par saaf hai.
- Sach jo baqi hai, chhupaya nahi: publish abhi copy-paste
  hai jab tak BulkPublish connect na ho (70), live analytics
  manual record hai jab tak asal source connect na ho, inbox
  auto-pull nahi hai (record haath se/MCP se ata hai), aur
  website/tool live honay ke baad hi live SEO check hoga
  (102). Asad ke steps LAUNCH.md mein hain: BulkPublish
  account + OAuth, GitHub Pages on, chahay to backend deploy.

## Final pass — baqi 2 khulay + naya scan (2026-12-12 raat)

- Issue 70 (BulkPublish asal test): docs se asal contract confirm
  kiya (list_channels, create_post, publish_post, upload_media,
  Bearer key). Purana andaza payload galat tha, scheduler poora
  asal contract par dobara likha. Mock provider se 13 test pass:
  success, media, error, isError, timeout, bara jawab, guards.
  Asal account par test ab bhi Asad ke connect honay ke baad hi
  hoga, is liye 70 tick nahi kiya gaya.
- Issue 102 (live SEO): local poora audit hua, favicon PNG,
  OG/Twitter, schema, llms, sitemap fix hue. SEO 292: done 102,
  partial 32, missing 22, N/A 136. Live check Pages on honay
  ke baad, 102 tick nahi kiya gaya.
- Naya scan: 5 naye issue fix (dead show-more button, IPv6
  backend address, Enter key, Content-Type 415, .env escape).
- Kul issues ab 981, fix 979, khulay wahi 2 (70, 102) jo
  Asad ke steps ke baghair band nahi hotay.
- Tests: 419/419 pass.
