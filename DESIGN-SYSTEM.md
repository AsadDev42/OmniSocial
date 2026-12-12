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
