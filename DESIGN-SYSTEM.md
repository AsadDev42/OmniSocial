# OmniSocial Design System

It is built on two skills:

- **UI/UX Pro Max** (nextlevelbuilder/ui-ux-pro-max-skill, MIT) — design intelligence,
  three-layer tokens (primitive → semantic → component), component states,
  accessibility checks.
- **Unslop** (heydamir/unslop, Damir Sokolovsky, CC BY 4.0) — removing AI slop:
  quiet chrome, one accent, real hierarchy, whitespace, no generic gradient/emoji/glow.

The source file for tokens is `design-tokens.css` — the tool (`index.html`) and the website
(`website/index.html`) both use it. Hardcoded colors are not allowed.
The same file owns the shared button, hidden state, skip link, selection,
placeholder, coarse-pointer heights, and reduced-motion rules. Page CSS
selects variants and changes layout; it does not redefine the primary button.

## Direction

- **Product:** managing all social accounts in one place for creators and small agencies
  — post, calendar, outreach, analytics.
- **Character:** exact, calm, like an operator.
- **World:** A studio desk / control room at night. Graphite neutrals, the screen's
  light only on the data.
- **Moments:** The real data of the calendar and queue, the platform name written plainly (no colored dots, Cycle 31).
  The chrome stays quiet, color only in the content.
- **Signature:** No decorative signature. The identity comes from the voice of the copy and the real data.
  (Earlier it was a status dot + mono counts; Asad said this is the AI look, so it was removed.)

## Tokens

### Colors (graphite ramp + one accent)

| Role | Token | Value |
|---|---|---|
| Page background | `--color-bg` | #141415 |
| Deep surface (sidebar) | `--color-surface-deep` | #0f0f10 |
| Card | `--color-surface` | #19191b |
| Raised / input / active row | `--color-surface-raised` | #232325 |
| Border (hairline, divider) | `--color-border` | text 8% |
| Border (control: input/button) | `--color-border-control` | text 40%, 3.4:1 on raised |
| Placeholder | `--color-placeholder` | #9d9da4, 5.8:1 on raised |
| Selection | `--color-selection-bg` | #7c4dff, white text 4.8:1 |
| Text primary | `--color-text` | #ededed |
| Text secondary | `--color-text-secondary` | #a1a1a6 |
| Text muted (meta only) | `--color-text-muted` | #9d9da4 |
| Accent (only one) | `--color-accent` | #8b5cf6 violet |
| Success / warning / danger / info | `--color-success` and so on | #4cc38a / #e5a13d / #f2555a / #93c5fd |

The accent should be only a small percent of the screen: the primary action, selection, one key number.
Primary buttons are neutral in both themes: graphite on a light surface, off-white on dark. Violet is reserved for branding, navigation selection, links, and focus.

The light theme uses the same semantic tokens, with different values:
background #f7f7f5, surface #ffffff, raised #efefec, text #171719,
secondary #45454c, muted/placeholder #55555e (6.4:1 on raised),
control border text 48% (3.2:1 on raised), accent/selection #6d28d9
(white text 7.1:1).

### Typography

- Family: system font stack (no webfont is loaded, so the file stays light), mono only for real code. Meta/counts will not be mono.
- Scale: 13 secondary/meta · 14 body/nav · 15 larger body · 16 reading
  text · 17 card title · 18 lead · 20 section · 28 page title / figures ·
  36 hero mobile · 56 hero desktop. (The 12px token was dead, so it was removed;
  the smallest text is now 13px.)
- Body line-height `--leading-body` is 1.55, applied through the tokens file's
  central rule.
- Weights are only 400, 500, 600. 700–900 are not allowed. Hierarchy comes from size and color,
  not weight.
- Sentence case everywhere. Uppercase tracked labels are not allowed.
- Numbers use `tabular-nums`, in one format.

### Spacing — 4pt scale

4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96 (`--space-1` … `--space-24`).
Small space inside a group, large space between groups. Nav rows are 36px on desktop (44px on a coarse pointer), gap 4px.
Card padding 20–24, page edges 24–32, landing sections 80–96.

### Radius, depth, motion

- Radius: small 6, control 8 (`--radius-control`: button, input, nav row
  all use this), medium 10, card 14. Nested radius = outer − padding.
  Not everything will be a pill.
- Depth on the dark theme comes from surface steps + hairline, not shadow.
  `--shadow-float` only for floating things.
- Motion: one easing `cubic-bezier(0.22,1,0.36,1)`, two durations: hover
  140ms, menu 200ms. Looping animation, bounce, hover-scale are not allowed.

### Layout and breakpoints

Layout sizes are tokens too, so a screen size changes one value, not many rules.

| Token | Value | Use |
|---|---|---|
| `--sidebar-width` | 232px (248px at 1440+) | Left navigation |
| `--content-max` | 1120px (1240px at 1440+) | Widest the main column grows, centered |
| `--rail-width` | 300px (340px at 1440+) | Dashboard side column |
| `--composer-side` | 280px (320px at 1440+) | Composer settings column |
| `--page-pad-x`, `--page-pad-y` | fluid, 16px to 48px | Page padding |
| `--hit-target` | 44px | Smallest tap target on touch screens |

| Name | Width | Layout |
|---|---|---|
| Phone | up to 600px | Top bar, bottom navigation, one column, month calendar shows a dot per day |
| Compact | up to 900px | Same shell as phone, tablet portrait, roomier cards |
| Narrow laptop | up to 1100px | Sidebar stays, dashboard and composer stack to one column |
| Laptop | 901 to 1439px | The base layout: sidebar, centered content, side rails |
| Desktop | 1440px and up | Wider content and rails, two-column connect list |

`app.css` is one ordered file: base, shell, type, controls, surfaces, sections, overlays, utilities, responsive, accessibility. New rules go in the matching layer, and every value comes from a token.

## Components

| Component | Default | Hover | Active/selected | Disabled |
|---|---|---|---|---|
| Button primary | neutral high-contrast fill | neutral hover fill | native press | muted fill and text |
| Button secondary | raised bg, control border | border strong | scale .98 | muted text |
| Card | surface bg, hairline, radius 14 | border strong | — | — |
| Input | raised bg, control border, placeholder muted | border strong | focus ring | muted text |
| Nav row | transparent, secondary text | raised bg, primary text | raised bg + accent dot | muted |
| Status text | plain colored text, 13px medium, no background | — | — | — |

Every interactive element must have a `:focus-visible` ring (`--focus-ring`).

## Accessibility

- Body text contrast at least 4.5:1. Muted only for meta/caption.
- If there is text on the accent, check the contrast, otherwise keep dark text.
- Touch target is 40px on desktop (`--control-height`), and 44px on a coarse pointer
  (touch): button, input and nav row, all three. Nav rows are 36px in a desktop
  dense list, and 44px on touch.
- A control border is not a hairline: `--color-border-control` is darker
  so that the identity of the input/button stays above 3:1 (WCAG 1.4.11).
- The placeholder should be readable (above 4.5:1) but lighter than entered text.
- White text on the selection color should be above 4.5:1 (dark 4.8:1, light 7.1:1).
- Color alone should not carry meaning: a text label goes with the status.
- On `prefers-reduced-motion`, both transitions and animations are off,
  including pseudo-elements. This rule is central in the tokens file.

## Do / Don't (Unslop rules)

**Do**
- One accent, quiet chrome, richness only in data/content.
- Real hierarchy: one big number, the rest small and muted.
- Show grouping with whitespace.
- If you need icons, use one set only (Lucide), 16px, stroke 1.5, muted color.
- Plain copy: what the product does, who it is for. No period on a headline.

**Don't**
- Purple-blue gradient, gradient text, glow, radial wash, blobs — not allowed.
- Emoji in icons/labels — not allowed. Status dots are not allowed either, write plain text.
- An icon in every card, a sparkle badge, a "New" pill — not allowed.
- Hype words: supercharge, seamless, unlock, magic, game-changing — not allowed.
- Exclamation marks in the interface — not allowed.
- Pill radius on everything, every card the same size — not allowed, keep a rhythm.
- Hardcoded hex/px in a component — not allowed, use a token.

## When making a new page/component

1. Link `design-tokens.css`, do not make your own colors.
2. Spacing only from the scale, type only from the scale, weight 400–600.
3. Audit first: if there is a gradient, emoji, glow, uppercase label, or hype copy, remove it.
4. Check the focus ring and contrast, then ship.

## Unslop checklist — deep pass (2026-12-12)

Asad said a lot of things look like AI. This is what the audit found and removed:

**Copy**
- [x] Vague headings like "Everything you need is inside" / "5 AI agent teams with you" — now in the first person, in Asad's own voice: "My 10 social accounts, in one file"
- [x] Removed the claim comparing to Buffer/Later, and wrote the real problem in its place (10 accounts, a separate app for each)
- [x] What is not there yet is written plainly: publishing is copy-paste, data is in the browser and can be lost, Meta ads is still a plan
- [x] The real status of each agent team: running / half built / still a plan — not everything shown as "ready"

**Layout**
- [x] Removed the grid of 8 equal feature cards — now table-like rows, a real example in each row
- [x] Removed the 6 equal agent cards — a numbered list, the status on the right side in mono
- [x] Removed the 4 equal MCP step cards — a plain numbered list and an example of a real command
- [x] Removed the stats row (7 platforms, 10 accounts, 5 teams) — these were marketing numbers, not useful
- [x] Removed the strip of platform pills
- [x] Removed the pricing card checklist — the big price and a two-line explanation are left
- [x] Removed the closed boxes of the FAQ — hairline rows, + / – marks
- [x] The hero is now asymmetric: text on the left, a glimpse of the tool's real queue on the right, running down the page. A real post, a real time, a real status

**Tool**
- [x] Removed the 4 equal stat cards — the numbers are in one strip, and the color changes if a follow-up is due
- [x] Removed the equal cards of accounts/connect/agents/library — all are list rows, a dense operator feel
- [x] Groups in the sidebar (Daily work / Accounts / System) and counts (ready posts, due follow-ups, connected)
- [x] The dashboard in two parts: the big queue on the left, a small rail of best times on the right
- [x] A large writing area in the composer, settings on the side, the character bar alongside
- [x] Removed `alert()`, a small toast appears at the bottom
- [x] Removed the emoji (⏳), empty states now say what the next step is
- [x] The dashboard title is today's date, not "Dashboard", and the sub-line gives the real status

**Rule to remember**
- When making a new section, first ask: is this a card grid? If yes, make rows or a list
- Write a half-built feature as half-built
- Every claim comes with a real example: a real account, a real time, a real number

## Senior designer audit — AI labels pass (2026-12-12)

Asad's complaint: "AI labels are also the AI kind." This meant that after removing slop, the
small mono labels, numbering and dots that were left had themselves become the new AI
look. This is what the audit found and fixed:

**Labels and decoration**
- [x] Removed the mono eyebrow above the hero ("Asad Farooq · Lahore · Pixel2Tech") —
  the name is now in ordinary sentences in the hero paragraph and footer
- [x] Removed the violet status dot next to the logo, in both places. The wordmark stands alone
- [x] Removed the platform color dots (website preview, accounts, connect) —
  the platform name was already written, the dot was only decoration
- [x] Removed the 01–05 numbering of the agent teams, from both the website and the tool.
  The number gave no information
- [x] Removed the mono sub-labels under feature rows ("composer + queue")
- [x] Removed the tinted background of status badges — now plain colored text
  (Ready / Draft / Follow-up due), not a box
- [x] Removed the terminal-style quote block (`> schedule for tomorrow at 9...` in mono) — now the example is in ordinary
  sentences, the way a person would say it
- [x] Mono font is now only for real code (`mcp.json`). Meta, counts, dates,
  status, nav counts are all in sans, and numbers stay straight with tabular-nums
- [x] The signature detail (status dot + mono counts) is gone. There is no signature decoration;
  the identity comes from the voice of the copy and the real data

**Typography and reading**
- [x] Website body from 14px to 16px, hero paragraph 18px, line-height 1.6.
  A landing page is not as dense as the tool
- [x] Removed the period at the end of headings, fixed the measure and balance of h1/h2
- [x] Made muted text lighter (#9d9da4), contrast on the background 6.8:1
- [x] Form labels from 12px muted to 13px medium secondary

**Consistency, tool vs website**
- [x] Button and input radius is 8px in both places (earlier the website was 10, the tool 6)
- [x] Made the tool's h1/h2 larger so that the hierarchy matches the website
- [x] Status words are in sentence case everywhere, with one style of Roman Urdu/English:
  Ready, Draft, Posted, DM sent, Replied, Connected
- [x] Removed vanity numbers (posted, total DMs) from the dashboard strip — only ready,
  follow-up due and drafts are left, which matter for today's work

**Mobile and accessibility**
- [x] The tool's mobile sidebar used to be an empty 52px strip, with no text on the buttons.
  Now there is a horizontal nav on top, the labels are visible, and it scrolls
- [x] On mobile the website's nav links were hidden and there was no menu either.
  Now the links show on a second line
- [x] Preview rows stack on mobile, the caption is not cut off
- [x] Touch target of small action buttons 32px, nav rows 36px, inputs 40px (later everything became 44px on a coarse pointer, fix batch D)
- [x] Added aria-labels on the search, outreach and analytics inputs
  (a placeholder is not a label)
- [x] On mobile the calendar chips are hidden, leaving the day and "today"

**Rule to remember**
- Before adding a label, ask: is this information or decoration? If decoration, remove it
- Mono font is only for code. Making meta mono is the biggest sign of AI design
- Numbering, dot, badge only when it tells the real status, otherwise write plain text


## Design checklist pass (2026-12-12)

The checklist of 100 things is in DESIGN-CHECKLIST.md, with the verdict for both the website and the tool.
The fixes of that pass are written there. Partial items were not hidden.


## Verified layout patterns

- **Workspace shell:** one centered search affordance. Desktop sidebar and mobile bottom navigation use the same section labels and active-state logic. The mobile header shows a plain search label, not a keycap inside a button.
- **Workspace page:** page titles use the same 28px semibold scale. Panels and previews share the 14px surface radius; buttons and inputs use the 8px control radius.
- **Composer:** choose the account, write the caption, then queue the post. Optional caption actions live under Caption tools, and time suggestions sit next to the scheduling fields. The confirmation and validation flow is unchanged. No fixed action stack can obscure the caption.
- **Setup:** remove list indentation from setup rows; retain the explanation that manual publishing does not require a provider. Metric cards use five columns where they fit and reflow to three or two without horizontal scrolling.
- **Pages and status:** marketing shares the same primary button and panel corners; an unfocused skip link cannot peek into the viewport. WhatsApp keeps the service controls together and does not show a blank facts region before a response.

Run `CHROMIUM_PATH=… python scripts/qa_design_system.py` for the shared
app/website control checks across five widths and both themes.

The current platform-wide component and navigation contract is documented in [Studio design system](STUDIO-SYSTEM.md).
