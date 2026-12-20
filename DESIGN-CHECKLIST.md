# OmniSocial Design Checklist — 100 cheezain

Asad ki farmaish par bani (2026-12-12). Bunyad: Unslop (Damir Sokolovsky, CC BY 4.0),
UI/UX Pro Max aur apna DESIGN-SYSTEM.md. Har item par website aur tool dono ka verdict.
Verdict fix ke baad ka hai. Jo partial hai wo sach mein partial hai, chhupaya nahi.

## Typography

1. Aik hi font family, system stack, koi webfont load nahi — Website: done · Tool: done
2. Type scale tokens se hai, one-off sizes nahi — Website: done · Tool: done
3. Weights sirf 400/500/600, 700+ nahi — Website: done · Tool: done
4. Body line-height parhne ke qabil (1.55-1.65) — Website: done · Tool: done
5. Heading letter-spacing sirf baray size par tight — Website: done · Tool: done
6. Chhota text 12px se neeche nahi — Website: done · Tool: done
7. Numbers tabular-nums, aik format — Website: done · Tool: done
8. Sentence case, uppercase tracked labels nahi — Website: done · Tool: done
9. Paragraph measure 38rem ke aas paas, lambi line nahi — Website: done · Tool: done
10. Heading text-wrap balance, paragraph pretty — Website: done · Tool: done

## Spacing aur layout

11. 4pt spacing scale har jagah — Website: done · Tool: done
12. Group ke andar space chhota, groups ke darmiyan bara — Website: done · Tool: done
13. Page edges mobile/desktop par saans letay hain — Website: done · Tool: done
14. Aik jaisi rows ki height aur gap aik jaisa — Website: done · Tool: done
15. Alignment lines saaf, stray margin nahi — Website: done · Tool: done
16. Hero asymmetric hai, centered template nahi — Website: done · Tool: done
17. Sidebar 232px, content max-width bandha hua — Website: done · Tool: done
18. Cards ki barabar grid nahi, rows/list rhythm hai — Website: done · Tool: done
19. Nested radius outer minus padding ke qareeb — Website: done · Tool: done
20. Khali jagah grouping dikhati hai, sajawat nahi — Website: done · Tool: done
21. 320px par horizontal scroll nahi (code check, visual baqi) — Website: partial · Tool: partial
22. 200% zoom par reflow (code check, visual baqi) — Website: partial · Tool: partial

## Rang aur contrast

23. Graphite neutral ramp, tinted surfaces nahi — Website: done · Tool: done
24. Aik hi accent violet, chrome quiet — Website: done · Tool: done
25. Teen text roles: primary, secondary, muted — Website: done · Tool: done
26. Body text contrast 4.5:1 se zyada (15.7:1) — Website: done · Tool: done
27. Secondary/muted contrast 4.5:1 se zyada (7.2/6.8:1) — Website: done · Tool: done
28. Status rangon ka contrast theek, danger halka kiya — Website: done · Tool: done
29. Selection/accent par safed text 4.5:1 se oopar (violet-600, 4.8:1) — Website: done · Tool: done
30. Rang akela matlab nahi deta, text label saath hai — Website: done · Tool: done
31. Border hairline hai, neon/glow nahi — Website: done · Tool: done
32. Light theme bhi hai — Website: done · Tool: done

## Hierarchy

33. Har screen par aik sab se ahem cheez wazeh hai — Website: done · Tool: done
34. Aik primary action, baqi quiet — Website: done · Tool: done
35. Heading order sahi, h1 aik hi — Website: done · Tool: done
36. Section titles size/rang se alag, weight se nahi — Website: done · Tool: done
37. Vanity numbers nahi, sirf aaj ke kaam ke number — Website: done · Tool: done
38. Meta text secondary hai, content se muqabla nahi — Website: done · Tool: done
39. Nav mein active halat wazeh hai — Website: done · Tool: done
40. Chart/data mein aik cheez lead karti hai — Website: done · Tool: done

## Copy aur awaz

41. Headline product aur bande ko specific hai — Website: done · Tool: done
42. Hype alfaaz nahi: seamless, unlock, magic waghera — Website: done · Tool: done
43. Exclamation marks interface mein nahi — Website: done · Tool: done
44. Jo feature aadha hai, aadha hi likha hai — Website: done · Tool: done
45. Har daway ke saath asal misal/number hai — Website: done · Tool: done
46. Button label verb hai, kya hoga wazeh hai — Website: done · Tool: done
47. Khali halat agla qadam batati hai — Website: done · Tool: done
48. Error message wajah aur hal batata hai — Website: done · Tool: done
49. Status alfaaz har jagah aik andaaz ke hain — Website: done · Tool: done
50. Copy pehle shakhs mein, insani awaz — Website: done · Tool: done

## Components aur states

51. Button primary/secondary/ghost teen darjay — Website: done · Tool: done
52. Hover halat har interactive cheez par — Website: done · Tool: done
53. Active/press par chhota scale .98 — Website: done · Tool: done
54. Disabled halat wazeh, cursor samet — Website: done · Tool: done
55. Focus-visible ring keyboard par nazar ata hai — Website: done · Tool: done
56. Link aur button ka farq wazeh hai — Website: done · Tool: done
57. Nested interactive element nahi (a ke andar button nahi) — Website: done · Tool: done
58. Toast chhota hai, alert popup nahi — Website: done · Tool: done
59. Delete par confirm hai — Website: done · Tool: done
60. Delete ke baad undo hai — Website: done · Tool: done
61. Loading halat kaam ke hisaab se hai (local, instant) — Website: done · Tool: done
62. List row poori clickable ho to asal button hai — Website: done · Tool: done

## Forms

63. Har input ka label ya aria-label hai — Website: done · Tool: done
64. Placeholder label ka badal nahi hai — Website: done · Tool: done
65. Input type sahi: url, search, date, number — Website: done · Tool: done
66. Mobile keyboard sahi khulta hai (inputmode) — Website: done · Tool: done
67. Autocomplete/spellcheck jahan chahiye wahan hai — Website: done · Tool: done
68. Character limit live count aur bar ke saath — Website: done · Tool: done
69. Validation message field ke paas inline hai — Website: done · Tool: done
70. Dark native controls: color-scheme dark — Website: done · Tool: done

## Mobile aur responsive

71. Nav mobile par labels ke saath nazar ata hai — Website: done · Tool: done
72. Touch target 40px, coarse pointer par 44px — Website: done · Tool: done
73. Input font mobile par 16px, iOS zoom nahi — Website: done · Tool: done
74. Preview/rows mobile par stack hotay hain — Website: done · Tool: done
75. Calendar mobile par chips chhupti hain, din rehta hai — Website: done · Tool: done
76. Horizontal nav scroll ka ishara hai — Website: done · Tool: done
77. Table/grid mobile par kat-ta nahi — Website: done · Tool: done
78. Sticky sidebar mobile par upar ki patti ban jata hai — Website: done · Tool: done

## Accessibility

79. Skip link content tak hai — Website: done · Tool: done
80. Landmarks: header, nav, main, footer/aside — Website: done · Tool: done
81. Nav par aria-label, active par aria-current — Website: done · Tool: done
82. Keyboard se har kaam ho sakta hai — Website: done · Tool: done
83. Calendar din aur template rows keyboard button hain — Website: done · Tool: done
84. Progress bar par role aur aria values hain — Website: done · Tool: done
85. Toast aria-live se sunai deta hai — Website: done · Tool: done
86. Lang attribute sahi hai (en / ur-Latn) — Website: done · Tool: done
87. Forced-colors mode mein border nazar ata hai — Website: done · Tool: done
88. Print par nav/chrome chhup jata hai — Website: done · Tool: done

## Motion

89. Aik easing curve, do durations (140/200ms) — Website: done · Tool: done
90. Loop/bounce/hover-scale animation nahi — Website: done · Tool: done
91. prefers-reduced-motion par transitions + animations band (central, pseudo samait) — Website: done · Tool: done

## AI slop patterns

92. Gradient, glow, blob, gradient text nahi — Website: done · Tool: done
93. Emoji icon/label nahi, New pill nahi — Website: done · Tool: done
94. Mono font sirf asal code ke liye, meta ke liye nahi — Website: done · Tool: done
95. Eyebrow label, numbering, status dot sajawat nahi — Website: done · Tool: done

## Consistency

96. Tool aur website aik hi tokens use karte hain — Website: done · Tool: done
97. Radius, button height dono jagah aik — Website: done · Tool: done
98. Hardcoded rang sirf platform brand rang hain (data mein) — Website: done · Tool: done

## Performance feel

99. Koi framework/webfont nahi, halki files — Website: done · Tool: done
100. Offline/PWA install ho sakta hai — Website: done · Tool: done

## Counts

- Website: done 98 · partial 2 · missing 0
- Tool: done 98 · partial 2 · missing 0

## Is pass mein jo fix hua (2026-12-12)

- Skip link, theme-color, nav aria-label dono jagah; tool nav par aria-current
- Tool ke 10 h1 theek kiye: dashboard h1, baqi h2 page title, andar h3 (Cycle 5 mein code se dobara ginna: tool mein ab 1 h1 hai, website mein bhi 1)
- Clickable div (templates, hashtags, prompts, calendar din) asal button bane, keyboard chalega
- Nested a>button hataya, link-button aik hi element hai
- Labels: caption, bulk, bio, account note, connect checkbox sab par label/aria-label
- Input types: url/search/inputmode/autocomplete; mobile input 16px (iOS zoom band)
- Touch target coarse pointer par 40px; website nav/footer links 40px (baad mein 44px, fix batch D)
- Contrast: danger rang halka (#f2555a), selection violet-600 (safed text 4.8:1)
- color-scheme dark: date/time picker aur scrollbar dark theme se mel khate hain
- Font stack system hai, Inter/JetBrains naam thay lekin load nahi hotay thay, wo jhoot hataya
- Undefined .mono class hatayi, meta-text laga; charbar progressbar bana aria values ke saath
- Clipboard fail ho to toast batata hai; ghalat backup file par error toast
- Selection rang, caret rang, forced-colors aur print styles dono jagah
- Footer ke &nbsp; spacing hataye, flex gap laga; price/heading sizes tokens par aye

## Partial jo baqi hai, wajah ke saath

- 320px aur 200% zoom code se theek lagta hai, asal browser mein visual check baqi hai (is machine par browser nahi)

## Skills pass mein fix hua (2026-12-12, docs/reports/SKILLS-APPLIED.md)

- Light theme toggle tool + website, contrast check shuda, pasand yaad rehti hai
- Delete par Undo (post, outreach, bio), inline validation field ke paas
- PWA manifest + service worker offline cache + icons, install ho sakta hai
- Mobile nav scroll fade ishara, headings text-wrap balance dono jagah
- Analytics growth usi platform ke pichlay record se, bar par aria-label

## Fix batch D (2026-12-12)

- Dead tokens hataye, kul 84 tokens; `--radius-control` 8px sab controls ke liye
- Control border gehra (`--color-border-control`, 3:1 se oopar), placeholder rang token se (5.8:1 dark / 6.4:1 light)
- Selection contrast theek (dark 4.8:1, light 7.1:1), body line-height token se
- Coarse pointer par button/input/nav height 44px
- Reduced-motion central rule tokens file mein: animation + pseudo-elements samait
