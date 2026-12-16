# Technical Implementation Plan: Website Three.js 3D Stage & Upgraded Planning Stack

**Spec:** [`spec.md`](spec.md)
**Data Model:** [`data-model.md`](data-model.md)
**Tasks:** [`tasks.md`](tasks.md)
**Constitution:** [`../../memory/constitution.md`](../../memory/constitution.md)

## 1. Technical Context & Constraints

- **Runtime Surface:** Static multi-page website (`website/index.html`, `website/editorial.css`, `website/website.js`) served on GitHub Pages (`/OmniSocial/website/`) or same-origin Express backend under strict CSP (`script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'`).
- **Build Tooling:** Node.js v22.20+ (verified v26.13.1), `esbuild` + `three` (MIT license, devDependencies inside `tools/three-stage/` and tree-shaken into a single self-hosted IIFE artifact `website/three-stage.js`).
- **Zero Runtime Dependencies:** Browser loads only same-origin files (`website/three-stage.css` + `website/three-stage.js`). `tools/three-stage/node_modules/` stays gitignored; `vendor/three/LICENSE` documents MIT attribution.
- **Design System Lock:** Zero edits to `design-tokens.css`, `tools/ui/theme.css`, `shadcn.css`, `app.css`, `brand/*.svg`, or `--press-*` tokens.

## 2. Constitution Check (Pre-Design & Post-Design Gate)

| Constitution Article | Compliance Strategy | Gate Status |
| --- | --- | --- |
| **Art. I (Honest Boundaries)** | 3D Stage explicitly labeled *"Interactive 3D visual model. Never publishes or connects accounts."* | PASS |
| **Art. II (Design & Brand Lock)** | 3D materials read live `--color-bg`, `--color-surface`, `--color-surface-raised`, `--color-border-strong`, `--button-primary-bg` (`#6938dc`), `--color-accent` (`#6634d9`/`#a78bfa`), and `--color-text`. Matte architectural shading, zero neon glow. | PASS |
| **Art. III (Strict CSP & Budgets)** | Local `esbuild` bundle (`website/three-stage.js`), external `website/three-stage.css`, zero inline `style=`/`on*=`, `sw.js` `WEBSITE_PROOF` + `omnisocial-v41-r184`. | PASS |
| **Art. IV (A11y & Motion)** | `prefers-reduced-motion: reduce` freezes to static frame; explicit `>= 44px` Pause/Play button; keyboard-accessible mode buttons; `touch-action: pan-y` prevents scroll hijack; static SVG/DOM fallback when WebGL/JS unavailable. | PASS |
| **Art. V (Spec-Driven & QA)** | Spec-Kit + OpenSpec + Superpowers + UI/UX Pro Max + Draw.io + Excalidraw + Node tests + live Chrome 320/390/768/1440 Light/Dark verification. | PASS |

## 3. Architecture & Component Design

### 3.1 Build Pipeline (`tools/three-stage/`)
- `tools/three-stage/package.json`: `"private": true`, devDependencies: `"three": "0.183.2"`, `"esbuild": "0.28.2"`. Script `"build": "node build.mjs"`.
- `tools/three-stage/src/index.js`: Entrypoint exporting fault-tolerant initializers `initHeroBackdrop(canvas)` and `initStudioStage(root)` using instanced geometry (`< 15` draw calls, `< 12,000` triangles, `dpr <= 1.5`, zero per-frame allocations, `IntersectionObserver` + `visibilitychange` loop gating, and full GPU `dispose()` on `pagehide` / `webglcontextlost`).
- `tools/three-stage/build.mjs`: Runs `esbuild` (`bundle: true, minify: true, format: "iife", target: ["es2020"]`) emitting `website/three-stage.js` and copying Three.js's MIT `LICENSE` to `vendor/three/LICENSE`.

### 3.2 Stylesheet (`website/three-stage.css`)
- Scoped strictly to `.home-intro` (`.hero-3d-layer` behind content at `z-index: 0`, `pointer-events: none`) and `.home-3d-studio` (`#studio-3d`).
- Consumes ONLY existing semantic tokens (`--color-*`, `--space-*`, `--radius-*`, `--text-*`, `--font-sans`, `--ui-tint`, `--ui-shadow`).

### 3.3 Verification & Rollback Plan
- Automated Node tests (`backend/test/website-threejs.test.js` + full `backend/test/*.test.js`), `python scripts/qa_approved_identity.py`, `openspec validate website-threejs-3d-stage --strict`, and live headless Chrome verification across `320 / 390 / 768 / 1440` Light/Dark/reduced-motion/fallback.
- Rollback is a clean single-commit revert with zero API, database, or localStorage impact.
