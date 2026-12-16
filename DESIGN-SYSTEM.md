# OmniSocial Design System

## Current interface — 16 December 2026

The [shared build](tools/ui/README.md) supplies shadcn/ui controls, Geist, white surfaces and violet actions. Its tokens and geometry take precedence over the historical reference below. Preserve the logo, Calendar geometry, native semantics and focus. A current explicit preference can select dark mode. Edit tools/ui/layout.css and regenerate shadcn.css.

> **Single source of truth for OmniSocial's visual language, tokens, layout geometry, component contracts, accessibility floors, and anti-slop guardrails.**
> Last verified against live rendered pixels (`1440×900` Dark/Light & `390×844` Dark) and the full `493`-test suite on **2026-12-15**.

OmniSocial's design system stands on four documented foundations:

- **Unslop** (`heydamir/unslop` by Damir Sokolovsky `@heydamir`, CC BY 4.0) — quiet operator chrome, one accent, real numeric hierarchy, generous whitespace, concentric radii, zero AI tells (no gradients, glows, emoji chrome, badge clutter, or hype copy).
- **UI/UX Pro Max** (`nextlevelbuilder/ui-ux-pro-max-skill`, MIT) — strict three-layer token architecture (`primitive → semantic → component`), full interactive state coverage, and contrast verification.
- **IBM Carbon 2x Grid & Spacing** (`@carbon/layout@11.64.0`, Apache-2.0; license in `vendor/design/Carbon-Apache-2.0.txt`) — 4pt spacing scale and control heights.
- **Lucide Icons** (`lucide-static@1.91.0`, ISC; license in `vendor/design/Lucide-LICENSE.txt`) — one unified icon family at `16px–18px`, `stroke-width: 1.5`, vendored locally in `vendor/design/lucide-nav.svg`.

---

## 1. Brand Identity Lock (Do Not Modify)

The owner's approved **rounded L+dot** geometric mark and theme-aware wordmark/favicon pipeline are locked across the app, multi-page website, PWA manifests, and support pages.

| Asset Role | Light Theme | Dark Theme | Notes |
| --- | --- | --- | --- |
| Primary wordmark | `brand/omnisocial.svg` (`131×26`) | `brand/omnisocial-dark.svg` (`131×26`) | Swapped via `html[data-theme="light"]` CSS rules |
| Compact mark (`68px` sidebar / `≤360px` mobile) | `brand/icon-light.svg` (`26×26`) | `brand/icon-dark.svg` (`26×26`) | Same L+dot geometry, zero text clipping |
| Mark palette | `#743FE4` mark / `#19171f` wordmark | `#b99aff` mark / `#f5f3f8` wordmark | Never replace with raster approximations |
| Favicons & PWA icons | `favicon.svg` (prefers-color-scheme), `manifest-light.webmanifest`, `icon-192-light.png`, `icon-512-light.png` | `favicon.ico`, `favicon-32x32.png`, `apple-touch-icon.png`, `manifest.webmanifest`, `icon-192.png`, `icon-512.png` | Synced by `theme.js` on load and theme toggle |

---

## 2. Direction (5-Line Design Contract)

- **Product:** Free multi-channel social media operator workspace (connect accounts once, compose with live platform previews, manage queue/calendar/outreach/WhatsApp/analytics/team/sites/campaigns).
- **Character:** Exact, calm, operator-grade — never promotional or playful.
- **World:** Night studio desk / control room. Neutral Graphite surfaces in dark mode, warm paper surfaces in light mode; light and color live only in user content and data.
- **Moments:** Real queue items, calendar dates, authentic platform previews, verified account states, and crisp tabular counts.
- **Signature:** Zero decorative signature. No status dots beside brand names, no platform color dots beside platform names, no decorative monospace metadata, no glows or gradients.

---

## 3. CSS Architecture, Cascade & Hard Guardrails

All styles load strictly as external same-origin files under `index.html`'s CSP (`script-src 'self'; style-src 'self'; img-src 'self' data: blob: https:`). Inline `style=` attributes and `on*=` handlers are banned.

| Load Order | File | Ownership |
| --- | --- | --- |
| 1 | `design-tokens.css` | Three-layer tokens (primitive, semantic, component), dark/light themes, `.btn` / `.ghost` base, skip link, `[hidden]`, selection, placeholder, coarse pointer heights, `prefers-reduced-motion` |
| 2 | `preview.css` | Authentic per-platform live post preview frames (`19` platform layouts) |
| 3 | `app.css` | App shell grid, sidebar, header, main column, core controls, calendar, queue toolbar, dialogs, hairline depth rules |
| 4 | `workspace.css` | Connect-first `#s-entry`, Overview bento grid, `.post-destination` Composer row, shared form bands, native `<select>` chevron, WhatsApp/Team/Analytics layouts |
| 5 | `modules.css` | Contacts CRM, Competitors playbook, Sites & Funnels builder, Campaigns & AI hub, Carousel/Media/Ideas panels |
| 6 | `shell-chrome.css` | Top-right Notifications & Profile popovers, compact `.sidefoot`, `#cmd-open` control geometry, `[data-needs-setup]` Lucide lock cue, Settings responsive grid |
| Isolated | `site-preview.css` | Sandboxed iframe stylesheet for Sites & Funnels previews (zero access to workspace storage) |

**Non-negotiable engineering budgets:**
- `index.html` size must stay strictly **`< 70,000` bytes** (`backend/test/cycle8.test.js`).
- Zero third-party font CDNs or runtime icon CDNs (zero network dependency for UI rendering).
- Never use hardcoded hex colors in component rules — consume semantic or component custom properties from `design-tokens.css`.

---

## 4. Three-Layer Design Tokens (`design-tokens.css`)

### 4.1 Color Ramp (Graphite Neutrals + One Violet Accent)

| Semantic Role | Token | Dark Theme (`:root`) | Light Theme (`[data-theme="light"]`) | Verified Contrast / Rule |
| --- | --- | --- | --- | --- |
| Page canvas | `--color-bg` | `#141415` | `#f7f7f5` | Base canvas |
| Sidebar / shell chrome | `--studio-shell` / `--color-surface-deep` | `#0f0f10` | `#ffffff` (shell) / `#ececea` (deep) | Distinct chrome plane |
| Card / panel surface | `--color-surface` / `--card-bg` | `#19191b` | `#ffffff` | Hairline border step |
| Raised / input / hover | `--color-surface-raised` | `#232325` | `#efefec` | Active rows, inputs |
| Hairline border | `--color-border` / `--studio-rule` | `rgba(237,237,237,.08)` | `rgba(20,20,21,.12)` | Dividers & card edges |
| Strong border | `--color-border-strong` | `rgba(237,237,237,.16)` | `rgba(20,20,21,.24)` | Hover & dialog borders |
| Control border | `--color-border-control` | `rgba(237,237,237,.40)` | `rgba(20,20,21,.48)` | `3.4:1` dark / `3.2:1` light (`>= 3:1` WCAG 1.4.11) |
| Primary text | `--color-text` | `#ededed` | `#171719` | `> 15:1` |
| Secondary text | `--color-text-secondary` | `#a1a1a6` | `#45454c` | `>= 7:1` |
| Muted / meta text | `--color-text-muted` | `#9d9da4` | `#55555e` | `6.8:1` dark / `6.4:1` light |
| Placeholder text | `--color-placeholder` | `#9d9da4` | `#55555e` | `5.8:1` dark / `6.4:1` light on raised inputs |
| Primary button | `--button-primary-bg` / `--button-primary-text` | `#ededed` / `#141415` | `#171719` / `#ffffff` | Neutral high-contrast (`> 14:1`), NOT violet |
| Brand / focus accent | `--color-accent` / `--color-accent-hover` | `#8b5cf6` / `#a78bfa` | `#6d28d9` / `#5b21b6` | Active nav rail, focus rings, brand links only |
| White-on-violet selection / active step | `--color-selection-bg` / `--color-selection-text` | `#7c4dff` / `#ffffff` | `#6d28d9` / `#ffffff` | **`4.81:1` dark / `7.1:1` light** (`>= 4.5:1` WCAG AA) |
| Semantic status | `--color-success` / `--color-warning` / `--color-danger` / `--color-info` | `#4cc38a` / `#e5a13d` / `#f2555a` / `#93c5fd` | `#14713f` / `#92580a` / `#b4232a` / `#1d4ed8` | Always paired with explicit text labels |

> **Critical Contrast Rule:** Never place white text on `--color-accent` (`#8b5cf6` in dark mode is `4.26:1`, which fails WCAG AA). Whenever white text sits on a violet fill (text selection, notification counter badge, active `#s-entry` step badge, signed-in avatar), use `--color-selection-bg` + `--color-selection-text` (`4.81:1` dark, `7.1:1` light).

### 4.2 Typography System

- **Font families:** System UI sans (`--font-sans`) for all interface text; `--font-mono` strictly for real code, JSON, CLI snippets, and `<kbd>` keycaps — **never** for timestamps, counts, badges, or metadata.
- **Scale (`design-tokens.css`):**
  - `13px` (`--text-sm`): secondary meta, helper hints, form labels, nav group labels, table headers
  - `14px` (`--text-base`): body copy, controls, nav rows, list text
  - `15px` (`--text-md`): page subheadings, empty-state copy, dialog prompts
  - `16px` (`--text-read`): mobile form inputs (prevents iOS zoom), website body copy
  - `17px` (`--text-lg`): card headings, section titles (`.sectitle`, `.workspace-surface-head h2`, `.composer-settings-title`)
  - `18px` (`--text-lead`): website hero lead
  - `20px` (`--text-xl`): mobile compact KPI figures
  - `28px` (`--text-2xl`): page titles (`h1`, `.pagetitle`), KPI figures (`#dash-stats .n`, `.an-card .big`)
  - `32px–44px` (`clamp(2rem, 3.5cqi, 2.75rem)`): `#s-entry` display title (`#entry-title`)
  - `36px` (`--text-3xl`) / `56px` (`--text-display`): website hero mobile / desktop
- **Weights (Locked to `400` and `500` for hierarchy):**
  - Body text: `400` (`--weight-regular`), line-height `1.55` (`--leading-body`).
  - Page titles (`h1`, `.pagetitle`), section titles (`.sectitle`), card headers, active nav items, KPI figures, disclosure summaries, and button labels: **`500` (`--weight-medium`)**.
  - `600` (`--weight-semibold`) is limited strictly to inline `<b>`/`<strong>`, compact `11px` uppercase avatar initials/badge counts, and preview account names — never for headings or KPI numbers. `700–900` are banned.
- **Tracking & formatting:**
  - Headings (`h1`, `.pagetitle`, `#entry-title`): `-0.02em`, line-height `1.15`. Never tighten below `-0.025em`.
  - Sentence case everywhere. Uppercase tracked eyebrows are banned.
  - All numeric counts, dates, times, character meters, and metrics use `font-variant-numeric: tabular-nums`.
  - Short single-clause headings and page subheads omit trailing periods (except explicit multi-sentence notices or locked assertions such as Queue's `"Ready does not mean published."`).

### 4.3 4px Spatial Scale, Shell Dimensions & Concentric Radii

- **Spacing scale (`--space-1` to `--space-24`):** `4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96`.
- **Verified shell geometry (all exact multiples of `4px`):**
  - Desktop sidebar: `240px` expanded (`176px` at `761–1000px`, `68px` compact icon rail).
  - Desktop sidebar brand row: `36px` (`--nav-row-height`), matching the `36px` collapse button.
  - Desktop `#nav` group rhythm: `12px` top padding + `8px` top margin above group divider (`20px` separation), `8px` below group label, `36px` row height, `4px` sibling gap — all 4 groups (`15` items) fit at `1440×900` and `880px` height with **zero vertical scrollbar**.
  - Desktop `.sidefoot`: exact **`44px`** height (`1px` top border + `11px` top pad + `32px` `#sync-line`).
  - Desktop `.app-header`: exact **`64px`** height; `36px`-tall `#cmd-open`, Bell, and Profile buttons sit flush at exact **`y: 14px`**.
  - Mobile `.app-header` (`≤760px`): exact **`60px`** height (`padding: 0 12px`, `44px` controls centered vertically).
  - Mobile `#bottomnav` (`≤760px`): exact **`68px`** height (`1px` top border + `7px` top pad + `52px` buttons + `8px` bottom pad + safe-area inset).
- **Radius & Concentric Nesting Contract (`outer = inner + padding`):**
  - Unified card / panel / surface / dialog radius: **`12px`** (`--card-radius`, overriding `--radius-lg` across `app.css` and `workspace.css`).
  - Unified control radius (buttons, inputs, selects, nav rows, `#cmd-open` search trigger, chips, `#s-entry` step chips): **`8px`** (`--radius-control`). Pill `999px` on `#cmd-open` or `50%` circles on step indicators are banned (circles are reserved strictly for user avatars and the `8px` sync status dot).
  - Small inner radius (`<kbd>`, nested chips, `.plan-switch` tabs): **`4px–6px`**.
  - **Concentric containers:**
    - `.section .toolbar` (`#q-toolbar`, filter bars): `padding: 8px` + `8px` inner controls → **`16px`** outer radius (`calc(var(--radius-control) + var(--space-2))`).
    - `.shell-popover`: `padding: 4px` + `8px` inner menu rows → **`12px`** outer radius.
    - `.plan-switch`: `padding: 4px` + `6px` inner tabs → **`10px`** outer radius.
    - `#cmd-open`: `8px` outer radius cleanly nesting `4px` `Ctrl K` `<kbd>`.

### 4.4 Depth & Motion

- **Dark theme depth:** Surface elevation steps (`#0f0f10 → #141415 → #19191b → #232325`) + `1px` hairlines (`inset 0 1px 0 rgba(255,255,255,.07)` on raised active pills/dialogs). `--shadow-float` only on floating dialogs, menus, popovers, and toasts.
- **Light theme depth:** Hairline borders + subtle `0 1px 2px rgba(20,20,21,.05)` on cards and `0 8px 24px rgba(20,20,21,.08)` on floating layers.
- **Motion:** Single easing `cubic-bezier(0.22, 1, 0.36, 1)` (`--ease`), two durations: `140ms` (`--duration-fast`) for hover/focus color/border transitions, `200ms` (`--duration-base`) for view fade-up/popovers/toasts. Never use `transition: all`, never transition layout properties (`width`, `height`, `padding`, `margin`), no looping animations, no hover-scale lift on cards. `prefers-reduced-motion: reduce` disables all transitions and animations globally in `design-tokens.css`.

---

## 5. Navigation, Layouts & Component Contracts

### 5.1 Workspace Navigation (`index.html` + `shell-chrome.css`)

Four task-aligned groups in `#nav` (and mirrored in mobile `#more-sheet`), keeping every route reachable in one or two taps:

1. **Daily work:** Overview, Compose, Queue, Calendar, Library
2. **Conversations:** Contacts, Outreach, WhatsApp
3. **Growth:** Analytics, Competitors, Campaigns & AI, Sites & Funnels
4. **Workspace:** Accounts, Team, Settings (with hidden `Connections` route opened from Accounts / Connect-first entry)

- **Active item:** Left `2px` violet rail (`--color-accent`), `--studio-control-hover` fill, `1px` hairline ring, `500` weight.
- **Locked routes (`[data-needs-setup]`):** Display a crisp `16×16px` Lucide `lock` icon (`stroke-width: 1.5`) rendered via same-origin CSS `mask` (`data:image/svg+xml`, `currentColor` at `68%` opacity, `0` CSP violations) — never CSS `box-shadow` hacks. Hidden automatically in `68px` compact sidebar mode.
- **Topbar chrome:** Balanced 3-column grid: mobile brand (left, hidden on desktop), centered `#cmd-open` (`8px` radius, `36px` desktop / `44px` mobile), and right-aligned Bell (`#header-notif-btn`) + Profile (`#header-profile-btn`) popovers (`8px` radius, `36px` desktop / `44px` mobile).

### 5.2 Core Screen Patterns

- **Connect-First Entry (`#s-entry`):** Asymmetric 2-column grid (`1.2fr 1fr`, `32px` mobile / `48px` desktop vertical rhythm). Left column: context, `<h1>` (`32–44px`, `500`, `-0.02em`), subhead, primary `Sign in or create account` + secondary `Setup guide`. Right column: `12px` card with 3 numbered `32×32px` `8px`-radius step badges (`tabular-nums`; active step uses `--color-selection-bg` / `--color-selection-text` for `>= 4.81:1` contrast). Offline fallback band pinned cleanly underneath when signed out.
- **Overview Bento Grid (`#s-dashboard`):** Mixed-importance CSS Grid (`1.45fr 1fr` on wide containers, 1 column on narrow): wide `Next in your queue` + compact `Post status` action rows on top, full-width `Workspace at a glance` (`#dash-stats.strip` with `12px` cards and `28px` / `500` KPI figures), then `Follow-ups due` + `Followers by platform`, and full-width `Suggested posting times`. No decorative filler cells, no masonry.
- **Composer (`.post-destination` + 2-column workbench):**
  - `.post-destination` keeps **Platform (`0.9fr`) | Account (`1.2fr`) | Add account (`auto`)** aligned flush on **Row 1** (`0px` bottom delta, `44px` control height).
  - `#p-error` and `#account-hint` span `grid-column: 1 / -1` underneath and collapse (`display: none`) when `:empty` so zero orphan gap appears above the caption editor.
  - Native single-selects everywhere use one unified chevron (`12px` inset, `16px` icon, `36px` end padding, `forced-colors` native fallback).
- **Queue (`#s-queue`):** `16px`-radius `#q-toolbar` filter strip nesting `8px` controls (`8px` padding), status chips with visible pressed states, `12px` item cards, plain status text + subtle `8px` dot indicator only on post status metadata.
- **Multi-Page Public Site (`website/`):** Home, Features, Platforms (`website/platforms.html`), Publishing, Pricing, Compare (`website/compare.html`), Roadmap, FAQ, plus Help, Privacy, Terms, and 404 — all linked to `design-tokens.css` with matching neutral primary buttons, L+dot logo, and real product visuals.

### 5.3 Focus & Accessibility Contract

- Every interactive element (`a`, `button`, `input`, `select`, `textarea`, `summary`, `[tabindex="0"]`) displays `:focus-visible { outline: 2px solid var(--color-accent); outline-offset: 2px }` (and `Highlight` in `forced-colors: active`).
- Programmatic skip-link target `<main id="main" tabindex="-1">` keeps full DOM focusability (`document.activeElement === main`) while suppressing visual viewport borders (`main[tabindex="-1"]:focus, main[tabindex="-1"]:focus-visible { outline: none; box-shadow: none }`).
- Every active section provides an accessible `<h1>` (`.pagetitle` / `#entry-title` / `#dash-title`).
- Coarse pointer (`@media (pointer: coarse)`) enforces `>= 44px` touch targets on all buttons, inputs, nav rows, and links.
- All routes verified with `0px` horizontal overflow at `320px`, `390px`, `768px`, `1024px`, and `1440px` in both Dark and Light themes.

---

## 6. Unslop Do / Don't Guardrails (For Every Future Change)

**Do**
- Link `design-tokens.css` first; use semantic tokens for every color, radius, spacing step, and duration.
- Keep one clear primary action per screen in neutral high-contrast fill (`--button-primary-bg`).
- Maintain `500` weight on all headings, KPI figures, card titles, and disclosure summaries.
- Verify concentric corner math (`outer = inner + padding`) whenever placing controls inside a bordered container.
- Use plain, direct English (or owner-directed Roman Urdu) stating what actually works, what stays local, and what needs provider setup.

**Don't**
- Never add purple/blue gradients, radial washes, blurred blobs, glow shadows, or neon borders.
- Never use emoji as icons or status indicators; never invent raw CSS `box-shadow` shapes as icons when a Lucide SVG fits cleanly.
- Never place uppercase tracked eyebrows, meaningless `01/02/03` numbering, or monospace styling on non-code metadata.
- Never repeat equal-height marketing card grids or fake metrics / placeholder testimonials.
- Never use hype copy (`supercharge`, `seamless`, `unlock`, `magic`, `game-changing`) or exclamation marks in UI chrome.
- Never place white text directly on `--color-accent` (`#8b5cf6`) in dark mode.

---

## 7. Verified Audit Log — Polish Mode `/unslop` Pass (2026-12-15)

Run in **Polish Mode** (preserving approved Graphite palette, L+dot brand, and all platform features) across `1440×900` Dark/Light and `390×844` Dark.

| # | Audit Hit Found | Fix Applied | Verified Outcome |
| --- | --- | --- | --- |
| 1 | `#cmd-open` had `999px` pill radius clashing with `8px` Bell & Profile controls and `4px` `Ctrl K` | Set `#cmd-open { border-radius: var(--radius-control) }` (`8px`) in `shell-chrome.css` | Matches adjacent `8px` header buttons; nests `4px` `Ctrl K` cleanly |
| 2 | Compose `.post-destination` had `<p id="p-error">` stealing Grid Column 3, kicking `Add account` to Row 2 | Moved `#composer-add-account` into Column 3 in `index.html`; spanned `#p-error`/`#account-hint` `1/-1` + collapsed `:empty` in `workspace.css` | `Platform`, `Account`, `Add account` align on Row 1 (`0.00px` bottom delta); `#p-error` hidden when empty |
| 3 | Clicking or focusing `<main tabindex="-1">` drew a full-viewport violet focus border | Added `main[tabindex="-1"]:focus, main[tabindex="-1"]:focus-visible { outline: none; box-shadow: none }` in `app.css` | `0` stray viewport outline while keeping skip-link focus & interactive `:focus-visible` intact |
| 4 | `[data-needs-setup]::after` used a `12×10px` CSS `box-shadow` rectangle hack for locked nav items | Replaced with crisp `16×16px` Lucide `lock` SVG via CSS `mask` (`stroke-width: 1.5`, `currentColor`) in `shell-chrome.css` | Clean vector lock icon across all `12` locked routes, `0` CSP violations |
| 5 | `#s-entry` active step badge used white on `#8b5cf6` (`4.26:1` WCAG AA fail), `50%` circles, `-0.04em` title tracking, `clamp(1rem,6vh,5rem)` margin | Switched active step to `--color-selection-bg`/`--color-selection-text` (`4.81:1` dark / `7.1:1` light), `8px` `tabular-nums` step chips, `#entry-title` `-0.02em` / `500`, `var(--space-8)` / `var(--space-12)` margins | Passes WCAG AA in both themes; clean 4px rhythm |
| 6 | Card radius drift (`14px` `--radius-lg` vs `12px` `--card-radius`), non-scale `1.65rem` KPI numbers, `600` weight drift on headings/summaries | Unified all workspace cards to `var(--card-radius)` (`12px`), `#dash-stats .n` to `var(--text-2xl)` (`28px`) / `500`, and headings/KPIs/summaries to `var(--weight-medium)` (`500`) | Consistent `12px` card family and `500` heading/KPI hierarchy across every route |
| 7 | `#q-toolbar` `12px` outer radius pinched `8px` inner inputs (`8px` pad); sidebar `#nav` overflowed by `7px` at `1440×900` | Updated `.section .toolbar` to concentric `16px` (`calc(var(--radius-control) + var(--space-2))`); tightened `.shell-brand` (`36px`) and group spacing (`20px`/`8px`) | Zero corner pinch; `#nav` fits all `15` items at `1440×900` (`823.56px <= 844px`, `0` scrollbar) |
| 8 | Off-4px chrome heights (`61px` mobile header, `69px` mobile bottom nav, `45px` `.sidefoot`, `13.5px` desktop header offset) | Snapped mobile header to `60px`, `#bottomnav` to `68px`, `.sidefoot` to `44px`, desktop `.app-header` controls to `y: 14px` | All chrome heights strictly on the `4px` grid (`64/60/68/44px`) |
| 9 | Trailing periods on newly staged short single-clause subheads (`#entry-description`, step 1, Follow-ups, Compose, Settings) | Removed trailing periods in `index.html` while keeping locked multi-sentence / Queue `"Ready does not mean published."` copy intact | Cleaner scan across headings and subheads |
| 10 | Static workspace sections used `<h2>` for page titles while Overview/Entry/Settings used `<h1>` | Upgraded static `.pagetitle` headings in `index.html` to `<h1 class="pagetitle">` | Every active route exposes one semantic `<h1>` (`500` weight) |

**Automated & visual verification evidence (2026-12-15):**
- `index.html`: `< 70,000 B`, `0` inline `style=` / `on*=` attributes.
- Full backend & contract suite (`node --test backend/test/*.test.js`): **`493/493` passing, `0` failed**.
- Live Chromium check (`1440×900` Dark/Light & `390×844` Dark): `0` `console.error`, `0` `pageerror`, `0` CSP violations, `0px` horizontal overflow.

---

## 8. Earlier Historical Passes (2026-12-12, Preserved for Context)

- **Deep Unslop Pass (2026-12-12):** Removed generic 8-card feature grids, 6-card agent grids, vanity stat strips, emoji (`⏳`), `alert()`, and hype copy; moved to dense operator rows and honest feature statuses.
- **AI Labels Audit (2026-12-12):** Removed mono eyebrow tags, violet dot beside wordmark, platform color dots beside names, decorative `01–05` numbering, tinted status pill boxes, and non-code monospace counts.
- **100-Point Design Checklist:** Full historical verdict ledger remains in [`DESIGN-CHECKLIST.md`](DESIGN-CHECKLIST.md); component and state journey contracts remain in [`STUDIO-SYSTEM.md`](STUDIO-SYSTEM.md) and [`docs/product/UI.md`](docs/product/UI.md).

Run `CHROMIUM_PATH=… python scripts/qa_design_system.py` for multi-width control regression checks across `320 / 390 / 768 / 1024 / 1440` in both themes.

---

*Design polish methodology adapted from [Unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky (`@heydamir`), licensed under CC BY 4.0.*
