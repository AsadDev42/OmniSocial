# Why

OmniSocial's public homepage (`website/index.html`) currently has no 3D visual animation, and the project planning stack only wired the initial three Git skills without Spec-Kit governance artifacts or editable visual architecture/user-flow/ER diagrams.

Adding a restrained, architectural Three.js 3D stage to the public homepage—while keeping the locked white-first `shadcn/ui` + Geist + violet design system completely unchanged—gives visitors an interactive spatial view of how one weekly planner maps across 19 social channels, while upgrading the planning pipeline with Spec-Kit, Draw.io, and Excalidraw.

## What Changes

- **Public Homepage (`website/index.html`, `website/three-stage.css`, `website/three-stage.js`):**
  - Add a subtle, non-interactive Three.js architectural hero depth layer behind `.home-intro` (`aria-hidden="true"`, zero added vertical height so `#tour-calendar img` remains visible above `y = 700` on `320 / 390 / 1440`).
  - Add an interactive 4-mode Three.js 3D Multi-Channel Studio Stage (`<section class="home-3d-studio" id="studio-3d">`) placed after `.home-workflows`, supporting **Week calendar**, **19 channels**, **Queue & review**, and **Brand outreach** formations, pointer drag orbit without scroll hijacking, live Light/Dark theme token sync, WCAG 2.2.2 Pause/Play control, `prefers-reduced-motion` static rendering, and a clean static DOM/SVG fallback when WebGL or JavaScript is unavailable.
- **Build & Licensing (`tools/three-stage/`, `vendor/three/LICENSE`):**
  - Build a tree-shaken local bundle (`website/three-stage.js`) from `three` via `esbuild` so the site keeps strict `script-src 'self'` CSP with zero external CDN requests.
- **Offline Cache (`sw.js`):**
  - Cache `./website/three-stage.css` and `./website/three-stage.js` in `WEBSITE_PROOF` (non-blocking for app shell) and bump cache version to `omnisocial-v41-r184`.
- **Planning & Visual Specs (`.specify/`, `docs/product/diagrams/`, `docs/superpowers/plans/`, `tools/product-workflow/README.md`):**
  - Add Spec-Kit Constitution, Feature Spec, Technical Plan, Data Model, and Tasks; editable Draw.io diagrams for User Flows, Technical Architecture, and the 25-table SQLite ER schema; and the Superpowers TDD plan.

## Explicitly Unchanged Surfaces

- **Design System & Brand Lock:** `design-tokens.css`, `shadcn.css`, `tools/ui/*`, `brand/*.svg`, favicons, OG cards, manifests, and all `--press-*` token values remain untouched.
- **App Workspace & Calendar:** `index.html`, `app.js`, `app.css`, `workspace.js`, `modules.css`, Calendar interior, and all 16 workspace views remain untouched.
- **Backend, APIs & Storage:** Zero changes to Express API endpoints, auth/RBAC, SQLite schema, `localStorage` keys, or IndexedDB storage.
- **Detail Marketing Pages:** All 9 detail website pages (`features.html`, `platforms.html`, `publishing.html`, `pricing.html`, `compare.html`, `automation.html`, `changelog.html`, `roadmap.html`, `faq.html`) remain untouched.
