# Design: Website Three.js 3D Architectural Stage

## Design System Lock & UI/UX Pro Max Reconciliation

Local UI/UX Pro Max queries (`ux`: reduced motion, motion sensitivity, excessive motion, easing, alt text; `landing`: interactive 3D hero, minimal single-column) were reconciled against OmniSocial's locked [`DESIGN-SYSTEM.md`](../../../DESIGN-SYSTEM.md):

- **Accepted:** Single calm 3D centerpiece (no excessive motion), strict `prefers-reduced-motion: reduce` freeze, explicit Pause/Play button (`>= 44px`), non-blocking vertical page scroll (`touch-action: pan-y`, no wheel capture), accessible DOM controls + live region caption, and clean static fallback for no-WebGL / no-JS environments.
- **Rejected:** Dark-only hero canvas overrides, glowing purple/neon backdrops, scroll-jacking `ScrollTrigger` locks, and decorative emojis—all conflict with OmniSocial's white-first `shadcn/ui` + Geist + quiet operator aesthetic.

## Token Mapping & Theme Parity

`website/three-stage.js` reads computed CSS tokens from `document.documentElement` on initialization and whenever `data-theme` mutates (`MutationObserver`):

| Scene Element | Light Default (`data-theme="light"`) | Dark Mode (`data-theme="dark"`) | CSS Source Token |
| --- | --- | --- | --- |
| Stage backdrop | Crisp paper white (`#ffffff` / `#fafafa`) | Graphite surface (`#19191b`) | `--color-surface` |
| Architectural grid | Hairline cool zinc (`#e4e4e7`) | Subtle graphite hairline (`#27272c`) | `--color-border-strong` |
| Monolith & card bodies | Matte ceramic white (`#ffffff`) | Matte dark slate (`#26262b`) | `--color-surface-raised` |
| Brand accent dot & rails | Primary violet (`#6938dc`) | High-contrast violet (`#a78bfa`) | `--button-primary-bg` / `--color-accent` |
| 19 channel nodes | Verified 19-channel palette | Verified 19-channel palette | Synced with `website/website.js` |

## Responsive, Focus, Empty/Error & Permission States

- **Widths (`320 / 390 / 768 / 1440`):** Single-column stacked layout on `< 720px` (`min-block-size: 240px–270px`, 2×2 wrapped 44px mode buttons), balanced `16 / 9` stage (`320px–460px` height) on desktop, strictly `scrollWidth === innerWidth`.
- **Keyboard & Focus:** Mode buttons and Pause/Play toggle are native `<button type="button">` controls with `:focus-visible { outline: 2px solid var(--color-accent-hover); outline-offset: 2px }`. Canvas stays `aria-hidden="true"` so screen readers interact cleanly with semantic controls and `aria-live="polite"` status text.
- **Fallback & Error States:** Missing WebGL context, thrown renderer error, `webglcontextlost`, or disabled JavaScript reveals `.studio-3d-fallback` (an accessible SVG/DOM spatial diagram in matching tokens) and hides WebGL-only controls with zero console errors.
- **Permissions & Persistence:** Public read-only marketing showcase; zero auth checks, zero cookies, zero `localStorage` writes, zero network calls outside same-origin static assets.

## Compatibility & Rollback

- Purely additive to `website/index.html` and `sw.js` `WEBSITE_PROOF`. No API, database, or app-shell migration. Rollback is a clean single-commit revert.
