# OmniSocial Design System

> **Single source of truth for OmniSocial's white-first `shadcn/ui` + Geist visual language, dark-mode parity, token layers, CSS cascade, accessibility floors, and anti-slop guardrails.**
> Updated **2026-12-16** to match the active `shadcn.css` build (`tools/ui/build.mjs`), light/dark WCAG AA contrast remediation, and the service worker cache name in `sw.js` (the version changes with every release, so read it from that file).

OmniSocial's design system combines five local, zero-CDN foundations:

- **shadcn/ui (New York) + Tailwind v4 build** (`tools/ui/build.mjs`, MIT) — locally compiled control primitives (`button`, `badge`, `input`, `textarea`, `card`) and shared workspace/marketing overrides in `tools/ui/layout.css` -> `shadcn.css`.
- **Geist** (`@fontsource-variable/geist`, vendored locally at `vendor/design/geist.woff2`; license in `vendor/design/Geist-LICENSE.txt`) — single variable sans typeface across the workspace, public site, and support pages.
- **Unslop** (`heydamir/unslop` by Damir Sokolovsky `@heydamir`, CC BY 4.0) — quiet operator chrome, one violet accent, real numeric hierarchy, generous whitespace, concentric radii, zero AI tells.
- **IBM Carbon 2x Spacing** (`@carbon/layout@11.64.0`, Apache-2.0; license in `vendor/design/Carbon-Apache-2.0.txt`) — 4pt spacing scale and control heights.
- **Lucide Icons** (`lucide-static@1.91.0`, ISC; license in `vendor/design/Lucide-LICENSE.txt`) — unified icon family vendored locally in `vendor/design/lucide-nav.svg` and `vendor/design/workspace-icons.svg`.

---

## 1. Brand Identity Lock (Do Not Modify)

The owner's approved **rounded L+dot** geometric mark and theme-aware wordmark/favicon pipeline are locked across the app, multi-page website, PWA manifests, and support pages.

| Asset Role | Light Theme (Default) | Dark Theme | Notes |
| --- | --- | --- | --- |
| Primary wordmark | `brand/omnisocial.svg` (`131×26`) | `brand/omnisocial-dark.svg` (`131×26`) | Swapped via `html[data-theme]` CSS rules |
| Compact mark (`68px` sidebar / `≤360px` mobile) | `brand/icon-light.svg` (`26×26`) | `brand/icon-dark.svg` (`26×26`) | Same L+dot geometry, zero text clipping |
| Mark palette | `#743FE4` mark / `#19171f` wordmark | `#b99aff` mark / `#f5f3f8` wordmark | Never replace with raster approximations |
| Favicons & PWA manifests | `favicon.svg`, `manifest-light.webmanifest` (static default on `index.html`), `icon-192-light.png`, `icon-512-light.png` | `favicon.ico`, `favicon-32x32.png`, `apple-touch-icon.png`, `manifest.webmanifest`, `icon-192.png`, `icon-512.png` | Synced by `theme.js` / `app.js` on load and toggle |

---

## 2. Direction (5-Line Design Contract)

- **Product:** Local-first multi-channel social media workspace (compose with live previews, manage queue/calendar/library/contacts/outreach/WhatsApp/analytics/competitors/campaigns/sites/team, with optional self-hosted sync).
- **Character:** Exact, calm, operator-grade — crisp white default with intentional violet actions and full dark-mode parity.
- **World:** Clean white studio workspace (`#ffffff` canvas, `#fafafa` sidebar, `#f4f4f5` pills) in Light default; calm neutral Graphite (`#141415` / `#19191b`) when Dark mode is selected.
- **Moments:** Real queue items, calendar dates, authentic platform previews, verified account states, and crisp tabular counts.
- **Signature:** Zero decorative fluff. No purple/blue radial glows, no emoji chrome, no decorative monospace metadata, no hype copy.

---

## 3. CSS Architecture, Build Pipeline & Hard Guardrails

All styles load strictly as external same-origin files under strict CSP (`script-src 'self'; style-src 'self'; img-src 'self' data: blob: https:`). Inline `style=` attributes and `on*=` handlers are banned. Dynamic visual bars/colors use CSSOM via `[data-dyn]` filtered through an explicit safe property allowlist.

**Shared UI build rule:** Edit `tools/ui/layout.css` (or `tools/ui/theme.css` / `tools/ui/registry.tsx`) and regenerate `shadcn.css` via `npm run build` inside `tools/ui`. Never edit `shadcn.css` by hand without updating `tools/ui/layout.css`.

| Load Order | File | Ownership |
| --- | --- | --- |
| 1 | `design-tokens.css` | Base three-layer tokens (primitive, semantic, component), dark/light fallbacks, `.btn`/`.ghost` foundation, skip link, `[hidden]`, selection, coarse pointer heights, `prefers-reduced-motion` |
| 2 | `preview.css` | Authentic per-platform live post preview frames (`19` platform layouts) |
| 3 | `app.css` | App shell grid, sidebar, header, main column, core controls, calendar, queue toolbar, dialogs, destructive `.ghost.danger-text`, heading scroll margins |
| 4 | `workspace.css` | Entry layout, Overview bento grid, `.post-destination` Composer row, shared form bands, native `<select>` chevron, WhatsApp/Team/Analytics layouts |
| 5 | `modules.css` | Contacts CRM, Competitors playbook, Sites & Funnels builder, Campaigns & AI hub, Carousel/Media/Ideas panels |
| 6 | `shell-chrome.css` | Top-right Notifications & Profile popovers, compact `.sidefoot`, `#cmd-open` trigger, `[data-needs-setup]` Lucide lock cue, Settings responsive grid |
| 7 | `shadcn.css` | Compiled `tools/ui` New York primitives + `tools/ui/layout.css` white-first tokens, Geist font-face, violet primary CTA, dark-mode WCAG AA accent overrides, 3:1 `.ghost` borders, destructive button polish, marketing/pricing/FAQ polish |
| Isolated | `site-preview.css` | Sandboxed (`sandbox=""`) iframe stylesheet for Sites & Funnels previews under strict preview CSP |

**Non-negotiable engineering budgets:**
- `index.html` LF byte size must stay strictly **`< 70,000` bytes** (`backend/test/cycle8.test.js`).
- Zero third-party font CDNs or runtime icon CDNs (Geist and Lucide sprites are vendored locally and cached by `sw.js`).
- Preserve Calendar grid geometry, approved logo assets, native semantics, and visible keyboard focus on every edit.

---

## 4. Three-Layer Design Tokens (`design-tokens.css` + `tools/ui/layout.css`)

### 4.1 Color System (White-First Default + Dark-Mode WCAG AA Parity)

`theme.js` applies `data-theme="light"` by default before first paint unless an explicit `sm-theme-version === "2"` and `sm-theme === "dark"` preference is stored.

| Semantic Role | Token | Light Theme (Default) | Dark Theme (`[data-theme="dark"]`) | Verified Contrast / Rule |
| --- | --- | --- | --- | --- |
| Page canvas | `--color-bg` | `#ffffff` | `#141415` | Clean white default / Graphite dark |
| Sidebar / subtle chrome | `--color-surface-deep` | `#fafafa` | `#0f0f10` | Quiet chrome plane |
| Card / panel surface | `--color-surface` | `#ffffff` | `#19191b` | Border-defined elevation |
| Raised / pill / hover | `--color-surface-raised` | `#f4f4f5` | `#232325` | Active pills, subtle hover fills |
| Hairline border | `--color-border` | `#e4e4e7` | `rgba(237,237,237,.08)` | Dividers and card edges |
| Strong border | `--color-border-strong` | `#c4c4cc` | `rgba(237,237,237,.16)` | Secondary dividers & dialogs |
| Input control border | `--color-border-control` | `#90909a` | `rgba(237,237,237,.40)` | `3.16:1` light / `3.4:1` dark (`>= 3:1` WCAG 1.4.11) |
| Outline `.ghost` border | `--ui-ghost-border` | `#93939d` | `rgba(237,237,237,.36)` | `3.04:1` light / `3.02:1` dark (`>= 3:1` WCAG 1.4.11) |
| Primary text | `--color-text` | `#18181b` | `#ededed` | `> 15:1` |
| Secondary text | `--color-text-secondary` | `#52525b` | `#a1a1a6` | `>= 7:1` |
| Muted / meta text | `--color-text-muted` | `#64646f` | `#9d9da4` | `>= 5.8:1` |
| Placeholder text | `--color-placeholder` | `#70707a` | `#9d9da4` | `>= 4.8:1` |
| Primary CTA button | `--button-primary-bg` / `--button-primary-text` | `#6938dc` / `#ffffff` (`#5825c5` hover) | `#6938dc` / `#ffffff` (`#5825c5` hover) | **`6.31:1`** (`>= 4.5:1` WCAG AA) |
| Accent text / active icons | `--color-accent` / `--color-accent-hover` | `#6634d9` / `#5221b9` | `#a78bfa` / `#c4b5fd` | **`>= 5.90:1`** on dark `--ui-tint`, `6.45:1` on `#19191b`, `6.77:1` on `#141415` |
| Active tint surface | `--ui-tint` | `color-mix(in srgb, #6634d9 9%, #fff)` | `color-mix(in srgb, #8b5cf6 9%, #19191b)` | Active sidebar nav, active chips, workflow nav |
| White-on-violet selection | `--color-selection-bg` / `--color-selection-text` | `#6938dc` / `#ffffff` | `#7c4dff` / `#ffffff` | `6.31:1` light / `4.81:1` dark (`>= 4.5:1` WCAG AA) |
| Semantic status | `--color-success` / `--color-warning` / `--color-danger` / `--color-info` | `#14713f` / `#92580a` / `#b4232a` / `#1d4ed8` | `#4cc38a` / `#e5a13d` / `#f2555a` / `#93c5fd` | Destructive `.ghost.danger-text` uses `--color-danger` (`6.53:1` light / `5.20:1` dark) + danger border & hover tint |

> **Critical Contrast Rule:** Never use `#8b5cf6` for small text on dark surfaces (`3.79:1` fail) and never place white text on `#a78bfa` (`2.79:1` fail). Use `--color-accent` (`#6634d9` light / `#a78bfa` dark) for accent text/icons on canvas/tinted surfaces, and `--button-primary-bg` (`#6938dc`) or `--color-selection-bg` (`#7c4dff` dark) whenever `#ffffff` text sits on a violet fill.

### 4.2 Typography System

- **Font families:** `Geist, system-ui, sans-serif` (`--font-sans`) across all UI and website surfaces; `--font-mono` strictly for real code, JSON, CLI snippets, and `<kbd>` keycaps — never for timestamps, counts, or metadata.
- **Scale & hierarchy:**
  - `13px` (`--text-sm`): helper hints, labels, table headers, secondary meta
  - `14px` (`--text-base`): body copy, controls, nav rows, list text
  - `16px`: coarse-pointer inputs (prevents iOS zoom), Composer caption editor (`#p-text`)
  - `17px` (`--text-lg`): card headings and section `<h2>` headings
  - `clamp(1.65rem, 2.4vw, 2rem)` (`--studio-heading`): workspace `<h1>` page titles (`font-weight: 650`, `letter-spacing: -0.043em`, `line-height: 1.15`)
  - `clamp(2.15rem, 4.55vw, 4.35rem)`: marketing hero `<h1>` (`letter-spacing: -0.058em`, `line-height: 1.04`)
- **Formatting:** Sentence case everywhere; uppercase tracked eyebrows are banned; all numeric counts, dates, times, and metrics use `font-variant-numeric: tabular-nums`.

### 4.3 Spatial Scale, Shell Geometry & Radii

- **4pt spacing scale (`--space-1` to `--space-24`):** `4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96`.
- **Radii (`tools/ui/layout.css`):**
  - Cards, panels, dialogs, popovers: **`14px`** (`--card-radius`)
  - Controls (buttons, inputs, selects, nav items, chips): **`8px`** (`--button-radius`, `--radius-control`)
  - Search trigger (`#cmd-open`): **`10px`**; task shortcut strip (`.task-links`): **`12px`** outer nesting `8px` buttons (`4px` pad)
- **Shell dimensions:** Desktop sidebar `240px` (`68px` compact); desktop `.app-header` `64px`; mobile `.app-header` `60px`; mobile `#bottomnav` `68px`; sticky-header scroll offset `scroll-margin-top: 84px` on `#settings-title`, `.pagetitle`, and section `<h1>`.

### 4.3a Breakpoints in use (measured from the shipped CSS, 2026-12-20)

There are no breakpoint tokens: CSS custom properties cannot be used inside `@media`, so each file repeats raw pixel values. The split that matters is **760 / 761 px**: at 760 and below the app uses the compact layout (top bar and bottom navigation), from 761 up it uses the sidebar layout. Every other width is a local adjustment for one component.

| File | Widths used (count of `@media` rules) |
|---|---|
| `app.css` | `max 760` (55), `min 761` (8), `max 900` (5), `max 1100` (4), `max 1000` (4) |
| `shadcn.css` | `max 760` (9), `min 761` (6), `max 850` (2), `max 650` (2), `min 920` (1) |
| `workspace.css` | `max 520` (8), `max 760` (4), `max 700` (4), `min 761` (3), `max 360` (3) |
| `modules.css` | `max 760` (4), `max 640` (2), `max 960`, `max 520`, `max 390` (1 each) |
| `shell-chrome.css` | `min 761` (5), `max 600` (3), `max 760` (2), `max 1200` (2), `max 580` (1) |
| `complete-ui.css` | `min 900` (2), `min 700` (1), `max 560` (1) |

Rule for new work: use 760 / 761 for the phone-versus-desktop switch and do not add a new width unless a component cannot be fixed another way. Folding the other widths into a small shared set (for example 520, 760, 1100) is open work.

### 4.4 Depth & Motion

- **Light theme:** Crisp `1px` `--color-border` + subtle `--ui-shadow` (`0 1px 2px rgb(24 24 27 / .05), 0 3px 8px rgb(24 24 27 / .025)`) on cards and `--ui-elevated` on floating dialogs/menus/tour.
- **Dark theme:** Surface elevation steps (`#0f0f10 → #141415 → #19191b → #232325`) + crisp hairlines; `--shadow-float` on floating overlays.
- **Motion:** Single easing `cubic-bezier(0.22, 1, 0.36, 1)` (`--ease`), `140ms` fast / `200ms` base. `prefers-reduced-motion: reduce` disables all transitions and animations globally.

---

## 5. Navigation, Layouts & Accessibility Contract

### 5.1 Workspace Navigation (`index.html` + `shell-chrome.css` + `shadcn.css`)

Four task-aligned groups in `#nav` (and mobile `#more-sheet`):
1. **Daily work:** Overview, Compose, Queue, Calendar, Library
2. **Conversations:** Contacts, Outreach, WhatsApp
3. **Growth:** Analytics, Competitors, Campaigns & AI, Sites & Funnels
4. **Workspace:** Accounts, Team, Settings (with hidden `Connections` route opened from Accounts)

- **Active nav item:** `--ui-tint` background, `--color-accent` text/icon (`>= 5.90:1` dark, `>= 6.5:1` light), `font-weight: 600`, `8px` radius.
- **Everyday task shortcuts (`.task-links`):** Mounted by `workspace.js` across 8 screens (`More +`/`Less −`, `Escape` restores focus, `scroll-margin-top: 112px`).

### 5.2 Core Screen & Public Website Patterns

- **Local-First Entry (`#s-entry`):** Two-card shadcn choice (`Plan on this device` local planner primary + `Use a workspace` server option) generated by `tools/ui/build.mjs`.
- **Overview (`#s-dashboard`), Compose (`#s-composer`), Queue (`#s-queue`), Calendar (`#s-calendar`), Settings (`#s-settings`), and all 4 Growth/CRM modules:** Every active section provides one semantic `<h1>`, clean `h1 → h2 → h3` heading progression (no skipped levels), and red `.ghost.danger-text` styling for irreversible destructive actions.
- **Multi-Page Public Website (`website/`):** 10 pages — Home (`website/index.html`), Features (`features.html`), Publishing (`publishing.html`), Platforms (`platforms.html`), Compare (`compare.html`), Automation (`automation.html`), Changelog (`changelog.html`), Pricing (`pricing.html`), Roadmap (`roadmap.html`), FAQ (`faq.html`) — plus root Support pages (`help.html`, `privacy.html`, `terms.html`, `404.html`). All 13 indexable public URLs are synced in `update-sitemap.py` and `sitemap.xml`.
  - Active `.tour-picker` tabs use the elevated shadcn card without double stacked bottom underlines.
  - Active header nav links (`aria-current="page"`) and Features workflow nav links (`.workflow-nav a[aria-current="location"]`) use clean shadcn `--ui-tint` + `--color-accent` states.

### 5.3 Focus & Accessibility Contract

- Every interactive element displays `:focus-visible { outline: 2px solid var(--color-accent); outline-offset: 2px }` (while `<main tabindex="-1">` suppresses stray viewport borders).
- All 16 workspace sections expose one semantic `<h1>` and sequential heading levels (`h1 → h2 → h3`).
- Desktop interactive targets stay `>= 24px` (`>= 32px` on links and disclosures, WCAG 2.2 SC 2.5.8); mobile / coarse-pointer targets enforce `>= 44px`.
- `#theme-toggle` defaults statically to `"Dark theme"` / `aria-pressed="false"` in Light default and updates `aria-pressed="true"` when Dark mode is active.

---

## 6. Guardrails (For Every Future Change)

**Do**
- Edit `tools/ui/layout.css` and run `npm run build` in `tools/ui` so `shadcn.css` never drifts.
- Consume semantic tokens (`--color-*`, `--ui-*`, `--button-primary-*`) rather than hardcoded hex values in component styles.
- Verify WCAG AA text contrast (`>= 4.5:1`) and WCAG 1.4.11 control-border contrast (`>= 3:1`) in **both** Light and Dark themes.
- Keep `index.html` strictly under `70,000` LF bytes and verify `0` inline `style=`/`on*=` attributes.

**Don't**
- Never add glowing shadows, radial washes, emoji chrome, or hype copy (`supercharge`, `seamless`, `unlock`, `magic`).
- Never suppress red danger cues on destructive `.ghost.danger-text` buttons.
- Never allow unvalidated `data-dyn` properties (`position`, `z-index`, `inset`, `url(`, `expression(`) or `sandbox="allow-scripts"` on untrusted preview frames.

---

## 7. Historical Audit Log (Preserved for Context)

- **2026-12-16 (Audit Remediation, `sw.js` `r183`):** Fixed dark-mode `--color-accent` contrast (`#a78bfa`, `>= 5.90:1`), added `>= 3:1` `.ghost` borders (`--ui-ghost-border`), restored red `.ghost.danger-text` destructive buttons, upgraded all 4 JS-mounted module sections to `<h1>`, fixed heading skips (`h1 → h2`), fixed Settings sticky-header scroll margin (`84px`), raised WCAG 2.5.8 / mobile 44px targets, fixed Features active `.workflow-nav a[aria-current="location"]` and Marketing double active-state clash, updated `#theme-toggle` semantics and Instagram badge contrast (`#c71f5a`), and synced `DESIGN-SYSTEM.md`, `manifest-light.webmanifest`, and `sitemap.xml`.
- **2026-12-16 (PR #111–#113):** Introduced `tools/ui` (`shadcn/ui` New York + Geist + Lucide sprites), white `data-theme="light"` default (`sm-theme-version=2`), local-first `#s-entry`, channel pricing estimator, everyday `.task-links` shortcuts, and refreshed light `.webp` product captures.
- **2026-12-15 (Polish Mode `/unslop` Pass):** Aligned Compose `.post-destination` row, snapped chrome heights to 4px grid (`64/60/68/44px`), replaced lock box-shadow hack with Lucide SVG mask, and verified `320–1440px` layouts.
- **2026-12-12 (Deep Unslop & AI Labels Audit):** Removed generic marketing grids, emoji chrome, monospace metadata, and hype copy; historical ledger preserved in [`DESIGN-CHECKLIST.md`](DESIGN-CHECKLIST.md) and [`STUDIO-SYSTEM.md`](STUDIO-SYSTEM.md).

Run `CHROMIUM_PATH=… python scripts/qa_design_system.py` for multi-width control regression checks across `320 / 390 / 768 / 1024 / 1440` in both themes.
