# Press: OmniSocial’s public website system

## Current public components

Use the [shared shadcn/ui build](../tools/ui/README.md) alongside the editorial layout. The white theme starts before paint. The product tour uses real local screens with fictional data. Paid plans remain estimates. Keep the free planner action and external service requirements visible.

This is the marketing site, not a replacement for the planner’s Studio system. The same approved OmniSocial logo, favicon, UI images and theme.js apply. Keep screenshot source files and original product colors intact.

## Tokens and components

- Add the `site-press` class to the document’s `html` element and load `editorial.css` **after** `design-tokens.css`, `preview.css`, `website.css`, and `../shadcn.css` (plus `features-workflows.css` after `editorial.css` on `features.html`).
- `--press-paper` is the reading canvas. `--press-sheet` is a work surface for menus and editing. `--press-mat` frames evidence and marks selected states. `--press-accent` is a small emphasis or focus color; use `--press-action` with `--press-on-action` for the primary button. All required `--press-*` aliases stay locked to `design-tokens.css` and are complemented by Metricool-inspired section accent tokens (`--mc-plum`, `--mc-lime`, `--mc-orchid`, `--mc-sky`, `--mc-lavender`, `--mc-sage`) with full Light/Dark parity.
- Keep text on the ink, graphite or muted tokens. A hairline `--press-rule` separates chapters; a control border uses `--press-control`. Light and dark both use the same roles. Contrast pairs are tested in `scripts/qa_press_website.py`.
- Use `Geist, system-ui, sans-serif` (`--press-display` / `--press-ui`) across all public headings and controls, locked to five shared scale tokens: `--press-type-title` (hero `<h1>`, uniform across `.home-title-detail`), `--press-type-detail-title` (detail `<h1>`), `--press-type-section` (home `<h2>`), `--press-type-chapter` (detail chapter `<h2>`), and `--press-type-card` (`<h3>`). Monospace is reserved for real code. Use the shared spacing scale (`--press-width`, `--press-gutter`).
- Use `website/platform-icons.svg` (17 self-hosted CC0 SVG `<symbol>` marks covering all 19 destinations) wherever social platforms appear (homepage `.mc-platform-strip`, `#try-card`, `#client-example`, Bento logo bubbles, `#panel-queue`, `platforms.html` `.pf-badge` tiles, and `publishing.html` route chips), and `../vendor/design/lucide-nav.svg` for workflow/UI icons.
- Keep `website/pricing.html` `section#pricing.plans` protected via `:not(.plans *)` guards so the owner-locked pricing cards stay unchanged.
- Use `.editorial-header` (soft violet active route pill) and `.editorial-footer` (full-width dark-plum rounded-top band with `.mark-dark` on screen and `.mark-light` in print) for the shared route groups. Parallel desktop/mobile menu markup is hidden at its inactive breakpoint. Keep a single persistent app entry and submit control.
- Use `.chapter` followed by an `h2` and `.chapter-content`. For a text/screenshot pair, add `.chapter-spread` and keep the disclosure alongside the related example. For multiple named sections put the `.chapter-index` after the opening; the anchors must lead to existing content.
- Use a `.proof-shot` figure around the original image and a caption that explains what it shows and what is example data. Preserve its aspect ratio. Treat the screenshot as evidence, not a replacement for controls.
- Keep `.btn` for the main action, normal inline links for citations and next steps, the `.press-select` wrapper (hiding native Chromium `::picker-icon` except in forced colors) where a theme-consistent select arrow is needed, and `.task-index` or `.platform-index` for scannable rows.
- Home goes from purpose to screenshots and practice to the three steps and setup limits. “Ready” never means sent. Text animations have static equivalents without JS or with reduced motion; do not add loops, invisible text or motion-dependent controls.

## Gate

Run `qa_press_website`, `qa_visitor_planner`, `qa_approved_identity`, `qa_website_{platforms,compare,launch_guides}`, `qa_marketing_editorial`, `qa_homepage_text_motion` and `qa_offline_marketing`. Measure the tap paths on a narrow phone (`320px`, `390px`) and desktop (`981px`, `1440px`), verify both themes and compare with production after release. This is public marketing QA, not provider or hosted/workspace QA.

Every live stylesheet, SVG sprite (`website/platform-icons.svg`), screenshot and script has a cache URL in `sw.js`. Do not add a runtime dependency for this design. The release integrator increments the shared cache revision (`omnisocial-v41-r186`).
