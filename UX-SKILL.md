---
name: omnisocial-ux-design
description: OmniSocial UX design skill — har design change kya/kyun/kaise/reason/rule/design-sense ke saath. Simple misal usool, 28 UI sources se nikle rules, demo se seekha nav-crash sabak. Har OmniSocial UI kaam se pehle ye skill parho.
---

# OmniSocial UX Design Skill

## Sach wali buniyad
- Ye skill 28 UI sources (NN/g, Baymard, Material 3, Apple HIG, shadcn, Smashing, Carbon) se bani hai. Poori list: `~/workspace/your_files/OMNISOCIAL-UI-DESIGNER-KNOWLEDGE-2026-12-19.md`
- Asad ki reels Dg0fKYGNkko + DglD81uq89N @uidesignmahsa ki hain; channel ki 40 reels ke summaries/captions extract ho gaye hain (neeche 'Channel extract' section). Frames nahi dekhe, summary evidence hai — andaza kabhi nahi.
- Asad ka usool: **simple misal** — jo cheez ek misal se samajh na aaye, wo design abhi saaf nahi hai.

## Har design change ka lazmi format
Har change likho is tartib mein, warna change adhoora hai:
1. **Kya** — kya badla, ek line
2. **Kyun** — user ko kya masla tha
3. **Kaise** — code/UI mein kaisay kiya
4. **Reason** — saboot: source number, demo test, ya count. Bina saboot reason nahi
5. **Rule** — is se konsa hamesha wala rule banta hai
6. **Design sense** — designer ki nazar: hierarchy, spacing, ek primary action, nazar pehle kahan jati hai

## Lazmi rules (28 sources se)
1. Dashboard: 3-5 KPI cards, value + delta + sparkline. Chart sawal se bane, detail drill-down mein.
2. Har card ki fixed anatomy: summary card mein, poora data detail mein. Ek card, ek kaam.
3. Form single column, label upar hamesha visible, placeholder label nahi.
4. Fields kam se kam. Jo is platform/task ke liye relevant nahi, dikhao hi mat.
5. Error field ke paas inline, rang + icon, likha hua input kabhi na uray. Sirf toast par error nahi.
6. Empty state = wajah + 1 CTA. Loading = skeleton. Blank screen kabhi nahi.
7. Inbox = work queue: 3-pane desktop, 1-pane mobile + back. Assign/snooze wahin, page badle baghair.
8. Composer = accounts / editor / preview. Per-platform character ring, publish se pehle Checks panel.
9. Table ko poori jagah, toolbar + batch actions. Trend ke liye chart, compare ke liye table.
10. Navigation screen size se badle. Header mein 2-3 actions max, baaki overflow. Search live + scope label ke saath.

## Design sense check (har screen par)
- Nazar pehle kahan jati hai? Wahi sab se ahem cheez honi chahiye.
- Ek screen, ek primary button. Do baray button matlab koi primary nahi.
- Touch target kam se kam 44px. Focus ring har button/input par dikhe.
- Khali jagah dar nahi hai, saans hai. Card mein sab kuch bharna design nahi hai.
- Rang matlab rakhta hai: laal sirf khatra, hara sirf kamyabi. Sajawat ke liye rang nahi.
- Zaban ek: jo label user parhe, wahi us ke kaam ki zaban ho. Aadhi Roman Urdu aadhi English nahi.
- Reduced-motion par animation band. Harkat matlab ke liye, dikhaway ke liye nahi.

## Demo se seekha sabak (2026-12-19)
- Kya: nav 17 mein se 1 chala. Kyun: `recordMetricsLink`/`overview-metrics` element HTML mein nahi thay, script wahin ruk gayi, ~2,600 lines initialize nahi huin.
- Rule: **jo element kabhi ghayab ho sakta hai, us par guard lazmi hai** (`?.addEventListener`). Ek ghayab element poori app nahi rok sakta.
- Rule: design "ho gaya" tab hai jab demo laga kar click test pass ho. Code dekh kar done nahi kehna.
- Demo data hamesha label ke saath, sirf `?demo=1` par, asal data kabhi overwrite nahi.

## Kaam ka tareeqa
1. Pehle screen ko user ki nazar se dekho: pehla kaam kya hai, kitne click?
2. Upar wale 10 rules se check karo, jo toota wo likho.
3. Chhota chunk fix karo, demo laga kar click test karo, count batao (maslan nav 17/17).
4. Jo test nahi hua (screenshot, mobile, screen reader, asal account) saaf likho. Partial ko complete kabhi nahi.

## Reel extract — 17 Design Polish Tips (2026-12-19, asal extract)
- Source: Instagram reel Dg2mDu4Rx75, @charles.unemployed (Charles Liu), "17 Design Polish Tips to Give Claude (Before you publish)". Caption: comment "POLISH" for polish skill + prompt.
- Extract tareeqa: thumbnail parh kar title confirm, caption zeitgeist se, 17 points Facebook/Instagram crosspost summary se (search result). Video frames screenshot-by-screenshot nahi mil sakay (Instagram account connected nahi, media null) — points list crosspost summary se hai, frame-by-frame dawa nahi.
- 17 tips: 1) kam alignment lines, 2) meta tags + preview image, 3) animation 24fps+, 4) saaray shades ek hue family, 5) buttons ek line par, 6) eased gradient hard fade nahi, 7) code font slashed zero, 8) overlapping elements group mein fade, 9) active row highlight saaf alag, 10) apna design system tokens, 11) keyboard focus ring kabhi na hatao, 12) mobile sideways scroll band, 13) patli stroke/chhota text jo chhoti size par ghayab ho — nahi, 14) urgency lafz se ("Past due") sirf laal rang se nahi, 15) full-screen 100svh, 16) shadow background rang se tinted gray nahi, 17) opening quote mark text block ke kinare se bahar (hanging).

## AI slop na lage — lazmi check (reel + anti-slop sources)
- Slop test: pehli nazar mein lage "AI ne banaya hai" to tells dhoondo aur khatam karo.
- Purple-blue gradient, gradient text, har cheez rounded box, 3 barabar cards, centered hero — default tells hain, wajah ke baghair nahi.
- Ek accent, kam istemal. Pure #000/#fff nahi, hue-tinted near-black/off-white.
- Type scale asal ho (12/14/16/20/24/32), heading line-height ~1.1-1.2, body 1.5-1.6, parhne wala text 65ch tak, text-wrap balance/pretty.
- Numbers tabular-nums. Spacing 4px scale tokens se, magic numbers nahi.
- Har state designed: empty (wajah + 1 CTA), loading skeleton, error field ke paas, success. Unhappy state default = adhoora design.
- Asal product/data dikhao, abstract sajawat nahi. Copy specific ho, generic platitude nahi.
- Animation matlab ke liye, 24fps se neeche nahi, reduced-motion par band. Animation/interaction Asad ke kehne par remove nahi karne.
- Publish se pehle 17 tips wali list par har screen check karo, count batao kitne pass hue.

## 2026-12-19 apply (OmniSocial)
- Ho gaya: 100vh→100svh (2 jagah), overflow-x:clip, text-wrap balance/pretty, slashed zero, hanging quote, active nav/cmd accent bar, analytics eased gradient, buttons nowrap ek line, shadow tinted. Pehle se thay: meta/OG preview, focus ring, design tokens, tabular numbers (16 jagah).
- Baaki check: alignment lines ginna, overlapping group fade, urgency lafz har jagah, 24fps asal device par — live screenshot/device test ke baghair pass ka dawa nahi.

## Channel extract — @uidesignmahsa saari reels (2026-12-19)
- Source: Asad ki pehli do reels Dg0fKYGNkko (Google Calendar redesign) aur DglD81uq89N (WhatsApp redesign), dono @uidesignmahsa (25,889 followers, caption extract se confirm).
- Tareeqa sach: Instagram account connected nahi (`accounts` khali), is liye `hatch-zeitgeist` caption + `social.search` author search se channel ki **40 reels ke summaries/captions** mile (2026-11-08 se 2026-12-18 tak ke posts). Video frames screenshot-by-screenshot nahi dekhe — har reel ka kya/kyun/kaise summary evidence se hai, frame ka dawa nahi. Channel par is se zyada reels hon to wo is extract mein nahi hain; account connect ho to baaki bhi add honge.
- Reel list (40): hierarchy lesson DfpkmAhHFFJ, Pinterest Dg3D4RlM13O, IKEA Dg-rWaXBe6G, Outlook DhGWYKnhfRK, Zara Dg5os2fvat1, basic-design lesson DfaGU0fFe86, Gmail DgNkOpiA2_S, Calendar Dg0fKYGNkko, Etsy Dg8NgU8B5ir, YouTube DgnoyiRhau5, Amazon product DgTCYnjtH5T, Revolut Kids DgsyVZoBOhE, Calculator DgvXFvlhRMe, Facebook DgdVkhwKISs, presentation lesson Dfcq7KWCGQN, Starbucks Df7ioiymTD6, Netflix DgF12P_I37e, Food Tonight DgqNi46uNe9, Spotify DgDRCBuj1mz, Monzo DgYKZ6ouMRu, Airbnb DgAsOqNglVj, pretty-vs-usable Dfka-d9k_U1, Google Maps Df2ZFefFYsD, Audible/Stitch DgVwolauV5z, LinkedIn notifications Df493DUj37t, workflow Dfm_v-XCqIZ, Amazon home DfxPer4DPgD, Strava DgK_ZqPvRjU, Trainline DfuqqaYHKZA, WhatsApp DglD81uq89N, study-apps DfuuH8zioBV, Airbnb search Dfh00G1Eqfp, quit-design DfXhirkDKCI, seekhna DfU80pUHKS9, DoorDash Dgx6VDJM-e8, Figma Auto Layout DfsJVyskTNb, Booking.com DfsF38iEhsc, changing-requirements DgF5R-8AdME, Uber Eats Df-Hcc1iV2b, senior I-don't-know DffPyJbDGoZ.

### Wo kaise karti hai — uska tareeqa (40 reels se)
1. **Problem pehle, pixels baad mein:** har redesign shuru hota hai ek jumlay se — kya confusing/bikhra/chhupa hai (Calendar: cut-off blue labels; IKEA: price photo ke neeche daba; Outlook: action emails bheed mein). Figma baad mein khulta hai. Uska apna rule: "What problem am I trying to solve?"
2. **Hierarchy = pehli nazar ka jawab:** fazool hatao, main action sab se bara, user bina soche next step jane. "Cleaner" maqsad nahi, "know what to do next without thinking" maqsad hai.
3. **Key info bina scroll/tap:** name+price+stock (Zara/IKEA/Amazon), rating+hours+Free (Maps), unread count (WhatsApp), stars+next reward (Starbucks) — faislay wali info pehli screen par, detail expandable/swipe ke peeche.
4. **Bikhra hua group karo:** related cheez ek card/box/section mein — "Needs you" (Outlook), trust card (Airbnb), delivery 3 cards (Amazon), promotions stacked card (Gmail), time groups (Gmail/LinkedIn), topic clusters (Pinterest).
5. **Chips/pills dropdown se tez:** month chips (Calendar), filter chips (WhatsApp/DoorDash/IKEA accessories), amenity chips (Airbnb), nav chips (Amazon/Booking). Ek tap, sab options visible.
6. **Primary action thumb zone mein, pinned/floating:** Add to bag (IKEA), Directions (Maps), Check availability (Airbnb), compose (Outlook), search button (Uber Eats), floating pill nav (WhatsApp/Gmail/Spotify/Monzo). Secondary nav chhota, primary bara.
7. **Photo/map hero jab wohi product hai:** Zara/Etsy/DoorDash food photo, Strava map, Netflix trailer, Airbnb photo. Photo ke foran baad naam + faislay wali info saaf sheet/card par.
8. **Consistency se calm:** same-height cards, ek grid rhythm, 8-point spacing (8/16/24/32), sirf 3-4 font sizes, pure black ki jagah dark gray, consistent white space. Random spacing = basic/noisy design.
9. **Glanceable badges/icons/color:** event color badges (Calendar), stock status, rating+time bina tap (Uber Eats), count badges (LinkedIn filters), content-type icon (Gmail). Bina khole purpose samajh aaye.
10. **Ek waqt mein ek cheez:** Airbnb search sirf Where/When/Who, baqi filters zaroorat par. Header ka ek job (Outlook), har section ka ek job.
11. **Personal/contextual cue upar:** greeting + resume (Spotify/Booking), "Coming up" next meetings (Calendar), progress gauge (Starbucks), time-based header (Tonight/Gmail groups).
12. **Plain zaban labels:** "Channels you may like" (YouTube), "Needs you", "7 new this morning" — system ki zaban nahi, user ki zaban.
13. **Before/after proof:** har redesign akhir mein side-by-side comparison. Change dikhao, sirf batao mat.
14. **System banao, manual fix nahi:** Auto Layout + components taake text/resize se layout na toote (Figma reel). Real apps ko "why" se study karo, look copy nahi (roz 20 min).
15. **Assume mat karo, test karo:** "I don't know, let's test it with users" senior rule. Har client change ko yes nahi — main flow bachao, sab se bari problem fix karke launch/test karo.

### Trade-off jo uske apne comments mein utha (lazmi check)
- Calm/clean ke chakkar mein density, business needs aur accessibility mar sakti hai: promotions dabana ad business hai (Gmail), chhote icons/tap targets accessibility masla, iOS-glass look brand identity kha sakta hai (Calendar/YouTube/Spotify comments). OmniSocial par rule: saaf karo lekin info ghayab nahi, tap target 44px se kam nahi, apni pehchan (rang/zaban) qaim rakho.

### OmniSocial par apply map (har screen check)
- Dashboard = Starbucks/Monzo pattern: hero number + progress + "Aaj karo" (Needs you), KPI cards same height, primary action thumb/first.
- Queue = WhatsApp/Gmail pattern: unread/failed item apne card mein lift, filter chips ek row, time groups, count badge.
- Composer = Calendar form pattern: title bara pehle, accounts chips, toggles ek row, Schedule pinned primary.
- Inbox = Outlook pattern: "Needs you" group pehle, agent/action card mein reply buttons wahin, search thumb reach.
- Analytics = Zara/Starbucks pattern: insight hero pehle, 4 KPI same height, range chips sticky, detail table neeche.
- Connect/Library = IKEA pattern: key info card mein, compatibility/status badge, expandable detail, floating/pinned primary.
- Har screen: problem ek jumlay mein likho pehle, phir 15 rules se check, before/after demo screenshot, count batao.
