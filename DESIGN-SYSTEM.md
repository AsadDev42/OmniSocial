# OmniSocial Design System

Do skills par bana hai:

- **UI/UX Pro Max** (nextlevelbuilder/ui-ux-pro-max-skill, MIT) — design intelligence,
  three-layer tokens (primitive → semantic → component), component states,
  accessibility checks.
- **Unslop** (heydamir/unslop, Damir Sokolovsky, CC BY 4.0) — AI slop khatam karna:
  quiet chrome, aik accent, asal hierarchy, whitespace, koi generic gradient/emoji/glow nahi.

Tokens ki asal file: `design-tokens.css` — tool (`index.html`) aur website
(`website/index.html`) dono yehi use karte hain. Hardcoded rang mana hai.

## Direction

- **Product:** Creator aur chhoti agency ke liye saaray social accounts aik jagah
  manage karna — post, calendar, outreach, analytics.
- **Character:** exact, calm, operator jaisa.
- **World:** Raat ka studio desk / control room. Graphite neutrals, screen ki
  roshni sirf data par.
- **Moments:** Calendar aur queue ka asal data, platform ke rang walay dots.
  Chrome quiet rahega, rang sirf content mein.
- **Signature:** Chhota status dot + mono counts. Har jagah yehi, aur kuch nahi.

## Tokens

### Colors (graphite ramp + aik accent)

| Role | Token | Value |
|---|---|---|
| Page background | `--color-bg` | #141415 |
| Deep surface (sidebar) | `--color-surface-deep` | #0f0f10 |
| Card | `--color-surface` | #19191b |
| Raised / input / active row | `--color-surface-raised` | #232325 |
| Border (hairline) | `--color-border` | text 8% |
| Text primary | `--color-text` | #ededed |
| Text secondary | `--color-text-secondary` | #a1a1a6 |
| Text muted (meta sirf) | `--color-text-muted` | #8e8e94 |
| Accent (aik hi) | `--color-accent` | #8b5cf6 violet |
| Success / warning / danger | `--color-success` waghera | #4cc38a / #e5a13d / #e5484d |

Accent screen ka chand percent hi ho: primary action, selection, aik key number.
Dark theme par primary button off-white hai, accent chhoti jagah par rehta hai.

### Typography

- Family: Inter (interface), JetBrains Mono (counts, meta, code).
- Scale: 12 meta · 13 secondary · 14 body/nav · 15 body bara · 17 card title ·
  20 section · 28 page title / figures · 36 hero mobile · 56 hero desktop.
- Weights sirf 400, 500, 600. 700–900 mana hai. Hierarchy size aur rang se,
  weight se nahi.
- Sentence case har jagah. Uppercase tracked labels mana hain.
- Numbers `tabular-nums`, aik hi format.

### Spacing — 4pt scale

4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96 (`--space-1` … `--space-24`).
Group ke andar space chhota, groups ke darmiyan bara. Nav rows 36px, gap 4px.
Cards padding 20–24, page edges 24–32, landing sections 80–96.

### Radius, depth, motion

- Radius: small 6, control 10, card 14, panel 18. Nested radius = outer − padding.
  Sab pill nahi hoga.
- Depth dark theme par surface steps + hairline se, shadow se nahi.
  Floating cheezon par hi `--shadow-float`.
- Motion: aik easing `cubic-bezier(0.22,1,0.36,1)`, hover 140ms, menu 200ms,
  entrance 360ms. Loop wali animation, bounce, hover-scale mana hai.

## Components

| Component | Default | Hover | Active/selected | Disabled |
|---|---|---|---|---|
| Button primary | off-white bg, dark text | white bg | scale .98 | muted bg, muted text |
| Button secondary | raised bg, hairline | border strong | scale .98 | muted text |
| Button accent | violet bg, white text | violet-400 | scale .98 | muted bg |
| Card | surface bg, hairline, radius 14 | border strong | — | — |
| Input | raised bg, hairline | border strong | focus ring | muted text |
| Nav row | transparent, secondary text | raised bg, primary text | raised bg + accent dot | muted |
| Badge | quiet tinted bg, radius 6, 12px medium | — | — | — |

Har interactive cheez par `:focus-visible` ring lazmi hai (`--focus-ring`).

## Accessibility

- Body text contrast kam az kam 4.5:1. Muted sirf meta/caption ke liye.
- Accent par text ho to contrast check karo, warna dark text rakho.
- Touch target kam az kam 40px (nav rows 36 sirf desktop dense list mein).
- Rang akela matlab na de: status ke saath text label bhi ho.
- `prefers-reduced-motion` par transitions band.

## Do / Don't (Unslop rules)

**Do**
- Aik accent, quiet chrome, richness sirf data/content mein.
- Asal hierarchy: aik bara number, baqi chhota aur muted.
- Whitespace se grouping dikhao.
- Icons chahiye hon to aik hi set (Lucide), 16px, stroke 1.5, muted rang.
- Copy seedhi: product kya karta hai, kis ke liye. Headline par period nahi.

**Don't**
- Purple-blue gradient, gradient text, glow, radial wash, blobs — mana.
- Emoji icons/labels mein — mana. Status dot use karo.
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
- [x] Sidebar mein groups (Roz ka kaam / Accounts / System) aur mono counts (ready posts, due follow-ups, connected)
- [x] Dashboard do hison mein: bari queue left, best times ka chhota rail right
- [x] Composer mein likhne ki jagah bari, settings side par, character bar saath
- [x] `alert()` hataya, neeche chhota toast ata hai
- [x] Emoji (⏳) hataya, khali halatein ab batati hain ke agla qadam kya hai
- [x] Dashboard ka title aaj ki tareekh hai, "Dashboard" nahi, aur sub-line asal haal batati hai

**Qaida jo yaad rakhna hai**
- Naya section banatay waqt pehle poochho: kya ye card grid hai? Agar haan, to rows ya list banao
- Jo feature aadha bana hai, usay aadha hi likho
- Har dawa ke saath asal misal: asal account, asal waqt, asal number
