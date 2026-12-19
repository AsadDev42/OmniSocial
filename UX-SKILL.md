---
name: omnisocial-ux-design
description: OmniSocial UX design skill — har design change kya/kyun/kaise/reason/rule/design-sense ke saath. Simple misal usool, 28 UI sources se nikle rules, demo se seekha nav-crash sabak. Har OmniSocial UI kaam se pehle ye skill parho.
---

# OmniSocial UX Design Skill

## Sach wali buniyad
- Ye skill 28 UI sources (NN/g, Baymard, Material 3, Apple HIG, shadcn, Smashing, Carbon) se bani hai. Poori list: `~/workspace/your_files/OMNISOCIAL-UI-DESIGNER-KNOWLEDGE-2026-12-19.md`
- Asad ki reels (Dg0fKYGNkko, DglD81uq89N) extract nahi ho sakin — Instagram account connected nahi tha. Is skill mein reel ka koi jhoota content nahi hai. Reel mile to "Reel extract" section mein asal baat add karo, andaza kabhi nahi.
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
