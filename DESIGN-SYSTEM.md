# OmniSocial Design System

Do skills par bana hai:

- **UI/UX Pro Max** (nextlevelbuilder/ui-ux-pro-max-skill, MIT) — design intelligence,
  three-layer tokens (primitive → semantic → component), component states,
  accessibility checks.
- **Unslop** (heydamir/unslop, Damir Sokolovsky, CC BY 4.0) — AI slop khatam karna:
  quiet chrome, aik accent, asal hierarchy, whitespace, koi generic gradient/emoji/glow nahi.

Tokens ki asal file: `design-tokens.css` — tool (`index.html`) aur website
(`website/index.html`) dono yehi use karte hain. Hardcoded rang mana hai.
Kul 84 tokens hain (dead tokens 2026-12-12 ko hata diye gaye). Usi file
mein central base rules bhi hain: body line-height, selection rang,
placeholder rang, coarse pointer par 44px heights, aur reduced-motion.

## Direction

- **Product:** Creator aur chhoti agency ke liye saaray social accounts aik jagah
  manage karna — post, calendar, outreach, analytics.
- **Character:** exact, calm, operator jaisa.
- **World:** Raat ka studio desk / control room. Graphite neutrals, screen ki
  roshni sirf data par.
- **Moments:** Calendar aur queue ka asal data, platform ka naam saaf likha hua (rang walay dot nahi, Cycle 31).
  Chrome quiet rahega, rang sirf content mein.
- **Signature:** Koi sajawati signature nahi. Pehchan copy ki awaz aur asal data se hai.
  (Pehle status dot + mono counts tha, Asad ne kaha yehi AI pehchan hai, hata diya.)

## Tokens

### Colors (graphite ramp + aik accent)

| Role | Token | Value |
|---|---|---|
| Page background | `--color-bg` | #141415 |
| Deep surface (sidebar) | `--color-surface-deep` | #0f0f10 |
| Card | `--color-surface` | #19191b |
| Raised / input / active row | `--color-surface-raised` | #232325 |
| Border (hairline, divider) | `--color-border` | text 8% |
| Border (control: input/button) | `--color-border-control` | text 40%, raised par 3.4:1 |
| Placeholder | `--color-placeholder` | #9d9da4, raised par 5.8:1 |
| Selection | `--color-selection-bg` | #7c4dff, safed text 4.8:1 |
| Text primary | `--color-text` | #ededed |
| Text secondary | `--color-text-secondary` | #a1a1a6 |
| Text muted (meta sirf) | `--color-text-muted` | #9d9da4 |
| Accent (aik hi) | `--color-accent` | #8b5cf6 violet |
| Success / warning / danger / info | `--color-success` waghera | #4cc38a / #e5a13d / #f2555a / #93c5fd |

Accent screen ka chand percent hi ho: primary action, selection, aik key number.
Dark theme par primary button off-white hai, accent chhoti jagah par rehta hai.

Light theme wohi semantic tokens use karta hai, values alag hain:
background #f7f7f5, surface #ffffff, raised #efefec, text #171719,
secondary #45454c, muted/placeholder #55555e (raised par 6.4:1),
control border text 48% (raised par 3.2:1), accent/selection #6d28d9
(safed text 7.1:1).

### Typography

- Family: system font stack (koi webfont load nahi hota, file halki rehti hai), mono sirf asal code ke liye. Meta/counts mono nahi hongay.
- Scale: 13 secondary/meta · 14 body/nav · 15 body bara · 16 parhne wala
  text · 17 card title · 18 lead · 20 section · 28 page title / figures ·
  36 hero mobile · 56 hero desktop. (12px wala token dead tha, hata diya;
  sab se chhota text ab 13px hai.)
- Body line-height `--leading-body` 1.55 hai, tokens file ki central rule
  se lagta hai.
- Weights sirf 400, 500, 600. 700–900 mana hai. Hierarchy size aur rang se,
  weight se nahi.
- Sentence case har jagah. Uppercase tracked labels mana hain.
- Numbers `tabular-nums`, aik hi format.

### Spacing — 4pt scale

4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96 (`--space-1` … `--space-24`).
Group ke andar space chhota, groups ke darmiyan bara. Nav rows desktop par 36px (coarse pointer par 44px), gap 4px.
Cards padding 20–24, page edges 24–32, landing sections 80–96.

### Radius, depth, motion

- Radius: small 6, control 8 (`--radius-control`: button, input, nav row
  sab yehi), medium 10, card 14. Nested radius = outer − padding.
  Sab pill nahi hoga.
- Depth dark theme par surface steps + hairline se, shadow se nahi.
  Floating cheezon par hi `--shadow-float`.
- Motion: aik easing `cubic-bezier(0.22,1,0.36,1)`, do durations: hover
  140ms, menu 200ms. Loop wali animation, bounce, hover-scale mana hai.

## Components

| Component | Default | Hover | Active/selected | Disabled |
|---|---|---|---|---|
| Button primary | off-white bg, dark text | white bg | scale .98 | muted bg, muted text |
| Button secondary | raised bg, control border | border strong | scale .98 | muted text |
| Card | surface bg, hairline, radius 14 | border strong | — | — |
| Input | raised bg, control border, placeholder muted | border strong | focus ring | muted text |
| Nav row | transparent, secondary text | raised bg, primary text | raised bg + accent dot | muted |
| Status text | rang wala saaf text, 13px medium, background nahi | — | — | — |

Har interactive cheez par `:focus-visible` ring lazmi hai (`--focus-ring`).

## Accessibility

- Body text contrast kam az kam 4.5:1. Muted sirf meta/caption ke liye.
- Accent par text ho to contrast check karo, warna dark text rakho.
- Touch target desktop par 40px (`--control-height`), coarse pointer
  (touch) par 44px: button, input aur nav row teeno. Nav rows desktop
  dense list mein 36px, touch par 44px.
- Control border hairline nahi hota: `--color-border-control` gehra hai
  taake input/button ki pehchan 3:1 se oopar rahe (WCAG 1.4.11).
- Placeholder parha ja sakay (4.5:1 se oopar) lekin entered text se halka ho.
- Selection rang par safed text 4.5:1 se oopar ho (dark 4.8:1, light 7.1:1).
- Rang akela matlab na de: status ke saath text label bhi ho.
- `prefers-reduced-motion` par transitions aur animations dono band,
  pseudo-elements samait. Ye rule tokens file mein central hai.

## Do / Don't (Unslop rules)

**Do**
- Aik accent, quiet chrome, richness sirf data/content mein.
- Asal hierarchy: aik bara number, baqi chhota aur muted.
- Whitespace se grouping dikhao.
- Icons chahiye hon to aik hi set (Lucide), 16px, stroke 1.5, muted rang.
- Copy seedhi: product kya karta hai, kis ke liye. Headline par period nahi.

**Don't**
- Purple-blue gradient, gradient text, glow, radial wash, blobs — mana.
- Emoji icons/labels mein — mana. Status dot bhi mana, saaf text likho.
- Har card mein icon, sparkle badge, "New" pill — mana.
- Hype alfaaz: supercharge, seamless, unlock, magic, game-changing — mana.
- Exclamation marks interface mein — mana.
- Har cheez pill radius, har card aik jaisa size — mana, rhythm rakho.
- Hardcoded hex/px component mein — mana, token use karo.

## Naya page/component banatay waqt

1. `design-tokens.css` link karo, apnay rang mat banao.
2. Spacing sirf scale se, type sirf scale se, weight 400–600.
3. Pehle audit: gradient, emoji, glow, uppercase label, hype copy hai to hatao.
4. Focus ring aur contrast check karo, phir ship karo.

## Unslop checklist — gehri pass (2026-12-12)

Asad ne kaha bohat si cheezain AI lag rahi hain. Audit mein ye mila aur hataya gaya:

**Copy**
- [x] "Jo chahiye, sab andar hai" / "5 AI agent teams tumharay saath" jaisi gol mol headings — ab pehle shakhs mein, Asad ki apni awaz: "Mere 10 social accounts, aik file mein"
- [x] Buffer/Later se muqabla wala dawa hataya, us ki jagah asal masla likha (10 accounts, har app alag)
- [x] Jo cheez abhi nahi hai wo saaf likhi: publish copy-paste hai, data browser mein hai aur gum ho sakta hai, Meta ads abhi plan hai
- [x] Har agent team ka asal haal: chal raha hai / aadha bana hai / abhi plan hai — sab ko "ready" nahi dikhaya

**Layout**
- [x] 8 barabar feature cards ki grid hatayi — ab table jaisi rows, har row mein asal misal
- [x] 6 barabar agent cards hataye — numbered list, haal right side par mono mein
- [x] 4 barabar MCP step cards hataye — seedhi numbered list aur asal command ki misal
- [x] Stats row (7 platforms, 10 accounts, 5 teams) hatayi — ye marketing number thay, kaam ke nahi
- [x] Platform pills ki patti hatayi
- [x] Pricing card checklist hataya — bari qeemat aur do line ki wazahat reh gayi
- [x] FAQ ke band dabay hataye — hairline rows, + / – nishan
- [x] Hero ab asymmetric hai: text left, tool ki asal queue jhalak right, neeche tak jaati hui. Asal post, asal waqt, asal status

**Tool**
- [x] 4 barabar stat cards hataye — numbers aik strip mein, follow-up due ho to rang badalta hai
- [x] Accounts/connect/agents/library ke barabar cards hataye — sab list rows hain, dense operator feel
- [x] Sidebar mein groups (Roz ka kaam / Accounts / System) aur counts (ready posts, due follow-ups, connected)
- [x] Dashboard do hison mein: bari queue left, best times ka chhota rail right
- [x] Composer mein likhne ki jagah bari, settings side par, character bar saath
- [x] `alert()` hataya, neeche chhota toast ata hai
- [x] Emoji (⏳) hataya, khali halatein ab batati hain ke agla qadam kya hai
- [x] Dashboard ka title aaj ki tareekh hai, "Dashboard" nahi, aur sub-line asal haal batati hai

**Qaida jo yaad rakhna hai**
- Naya section banatay waqt pehle poochho: kya ye card grid hai? Agar haan, to rows ya list banao
- Jo feature aadha bana hai, usay aadha hi likho
- Har dawa ke saath asal misal: asal account, asal waqt, asal number

## Senior designer audit — AI labels pass (2026-12-12)

Asad ki shikayat: "AI labels bhi AI walay hi hotay hain." Matlab slop hatanay ke
baad jo chhotay mono labels, numbering aur dots reh gaye thay, wohi nayi AI
pehchan ban gaye thay. Audit mein ye mila aur fix hua:

**Labels aur sajawat**
- [x] Hero ke upar mono eyebrow ("Asad Farooq · Lahore · Pixel2Tech") hataya —
  naam ab hero paragraph aur footer mein aam jumlay mein hai
- [x] Logo ke saath violet status dot hataya, dono jagah. Wordmark akela hai
- [x] Platform rang walay dots hataye (website preview, accounts, connect) —
  platform ka naam pehle se likha tha, dot sirf sajawat tha
- [x] Agent teams ki 01–05 numbering hatayi, website aur tool dono se.
  Number koi maloomat nahi de raha tha
- [x] Feature rows ke neeche mono sub-labels ("composer + queue") hataye
- [x] Status badges ka tinted background hataya — ab rang wala saaf text hai
  (Ready / Draft / Follow-up due), dabba nahi
- [x] Terminal wala quote block (`> kal 9 baje...` mono mein) hataya — ab aam
  jumlon mein misal hai, jaise banda bolta hai
- [x] Mono font ab sirf asal code (`mcp.json`) ke liye hai. Meta, counts, dates,
  status, nav counts sab sans mein hain, numbers tabular-nums se seedhay rehtay hain
- [x] Signature detail (status dot + mono counts) khatam. Koi signature sajawat
  nahi hai; pehchan copy ki awaz aur asal data se hai

**Typography aur parhna**
- [x] Website body 14px se 16px, hero paragraph 18px, line-height 1.6.
  Landing page tool jitni dense nahi hoti
- [x] Headings ke akhir se period hataya, h1/h2 ka measure aur balance theek kiya
- [x] Muted text halka kiya (#9d9da4), contrast background par 6.8:1
- [x] Form labels 12px muted se 13px medium secondary hue

**Consistency, tool vs website**
- [x] Button aur input radius dono jagah 8px (pehle website 10, tool 6 tha)
- [x] Tool ke h1/h2 baray kiye taake hierarchy website se mel khaye
- [x] Status alfaaz har jagah sentence case aur Roman Urdu/English ka aik hi
  andaaz: Ready, Draft, Posted, DM gaya, Jawab aya, Connected hai
- [x] Dashboard strip se vanity numbers (posted, kul DM) hataye — sirf ready,
  follow-up due aur drafts reh gaye, jo aaj ke kaam ke hain

**Mobile aur accessibility**
- [x] Tool ka mobile sidebar pehle 52px ki khali patti tha, buttons par text hi
  nahi tha. Ab upar horizontal nav hai, labels nazar atay hain, scroll hota hai
- [x] Website mobile par nav links chhupay hue thay aur menu bhi nahi tha.
  Ab links doosri line mein nazar atay hain
- [x] Preview rows mobile par stack hoti hain, caption kat-ta nahi
- [x] Chhotay action buttons ka touch target 32px, nav rows 36px, inputs 40px (baad mein coarse pointer par sab 44px ho gaye, fix batch D)
- [x] Search, outreach aur analytics inputs par aria-labels lage
  (placeholder label nahi hota)
- [x] Calendar mobile par chips chhup jati hain, din aur "aaj" reh jata hai

**Qaida jo yaad rakhna hai**
- Label laganay se pehle poochho: ye maloomat hai ya sajawat? Sajawat hai to hatao
- Mono font sirf code ke liye. Meta ko mono karna AI design ki sab se bari pehchan hai
- Numbering, dot, badge tabhi jab woh asal haal bataye, warna saaf text likho


## Design checklist pass (2026-12-12)

100 cheezon ki checklist DESIGN-CHECKLIST.md mein hai, website aur tool dono ke verdict ke saath.
Us pass ke fixes wahi likhay hain. Partial items chhupaye nahi gaye.
