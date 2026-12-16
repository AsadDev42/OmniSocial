# Website Three.js 3D Architectural Stage & Spec-Driven Workflow Upgrade Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (or superpowers:subagent-driven-development) to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upgrade OmniSocial's planning workflow with Spec-Kit, Draw.io, and Excalidraw alongside Superpowers, UI/UX Pro Max, and OpenSpec, and add a self-hosted, design-system-locked Three.js 3D interactive animation to `website/index.html`.

**Architecture:** Build a tree-shaken local Three.js IIFE bundle (`website/three-stage.js`) from `tools/three-stage/src/index.js` using `esbuild` so strict `script-src 'self'` CSP holds with zero runtime CDN requests. Pair it with `website/three-stage.css` consuming only OmniSocial's existing semantic CSS variables (`--color-*`, `--space-*`, `--radius-*`), mounted strictly on `website/index.html` with `prefers-reduced-motion` freeze, WCAG Pause/Play control, `IntersectionObserver` loop gating, and static SVG/DOM fallback.

**Tech Stack:** Vanilla ES2020 + Three.js 0.183.2 (MIT, tree-shaken via `esbuild` build-time only), CSS custom properties (locked `shadcn/ui` + Geist design system), Node.js `node:test`, Service Worker `sw.js`, OpenSpec 2.4.1, Spec-Kit, Draw.io XML.

**Spec:** [`.specify/specs/001-website-threejs-3d/spec.md`](../../../.specify/specs/001-website-threejs-3d/spec.md) and [`openspec/changes/website-threejs-3d-stage/specs/public-website/spec.md`](../../../openspec/changes/website-threejs-3d-stage/specs/public-website/spec.md)

## Global Constraints

- **Design System Lock:** Zero changes to `design-tokens.css`, `shadcn.css`, `tools/ui/*`, `brand/*.svg`, favicons, OG images, or `--press-*` tokens.
- **Strict CSP & Offline:** `script-src 'self'; style-src 'self'`; zero inline `style=` or `on*=`; zero external CDN URLs; register new assets in `sw.js` `WEBSITE_PROOF` and bump cache to `omnisocial-v41-r184`.
- **Opening Proof Geometry:** Preserve `#tour-calendar img` visible above `y = 700` at `320 / 390 / 1440`, exact `<h1>` text, 7 `.home-motion-word` spans, single primary CTA in `.intro-copy .row`, and `#try-form` positioned before `.home-workflows`.
- **Detail Page & App Isolation:** `index.html` remains `< 70,000` LF bytes and untouched; all 9 `website/*.html` detail pages remain untouched.
- **Accessibility & Performance:** `dpr <= 1.5`, `< 20` draw calls, zero per-frame object allocations, `>= 44px` interactive controls, WCAG `>= 4.5:1` text and `>= 3:1` border contrast in both Light and Dark themes.

## Review Focus

1. **WebGL unavailable / blocked or `webglcontextlost`:** Renderer initialization throws or loses context → must cleanly catch, dispose GPU resources, keep `.studio-3d-fallback` visible, hide WebGL-only controls, and log zero uncaught `pageerror` exceptions.
2. **`prefers-reduced-motion: reduce` enabled at load or toggled dynamically:** Hero 3D backdrop must stay idle/hidden, Studio Stage must render one crisp static frame (zero continuous RAF loop), and Pause/Play button must reflect paused state while allowing opt-in Play.
3. **JavaScript disabled (`java_script_enabled: false`):** Static architectural fallback diagram remains visible and readable inside `#studio-3d` with zero empty box collapse or broken interactive chrome.
4. **Rapid Light/Dark `#theme-toggle` + viewport resize (`320 ↔ 1440`):** `ResizeObserver` and `MutationObserver` must update canvas backing size, camera aspect, and material palette without stretching, horizontal scrollbar (`scrollWidth === innerWidth`), or GPU memory leak.
5. **Wheel/touch scroll over 3D viewport:** Pointer drag orbits the 3D model smoothly on horizontal/vertical drag, but mouse wheel and vertical touch gestures (`touch-action: pan-y`) never hijack or freeze page scrolling.

---

### Task 1: Planning Stack & OpenSpec Strict Validation

**Files:**
- Create: `.specify/memory/constitution.md`, `.specify/specs/001-website-threejs-3d/{spec,plan,data-model,tasks}.md`
- Create: `openspec/changes/website-threejs-3d-stage/{proposal,design,tasks}.md`, `openspec/changes/website-threejs-3d-stage/specs/public-website/spec.md`
- Create: `docs/product/diagrams/{user-flows,technical-architecture,database-er}.drawio`, `docs/product/diagrams/README.md`
- Modify: `tools/product-workflow/README.md`

- [x] Author Spec-Kit, OpenSpec, and editable Draw.io files on disk.
- [x] Run `OPENSPEC_TELEMETRY=0 tools/product-workflow/node_modules/.bin/openspec validate website-threejs-3d-stage --strict`.

---

### Task 2: Tree-Shaken Local Three.js Build Pipeline

**Files:**
- Create: `tools/three-stage/{package.json,build.mjs,src/index.js}`
- Create (generated): `website/three-stage.js`, `vendor/three/LICENSE`
- Test: `backend/test/website-threejs.test.js`

- [x] Write failing contract test `backend/test/website-threejs.test.js` and verify RED.
- [x] Implement `tools/three-stage/` and run `npm run build --prefix tools/three-stage`.
- [x] Run `node --check website/three-stage.js`.

---

### Task 3: Website Markup, Scoped Stylesheet & Service Worker Sync

**Files:**
- Create: `website/three-stage.css`
- Modify: `website/index.html`
- Modify: `sw.js`

- [x] Create `website/three-stage.css`, mount `#hero-3d-canvas` and `#studio-3d` in `website/index.html`, and update `sw.js` (`omnisocial-v41-r184`).
- [x] Verify `node --test backend/test/website-threejs.test.js` and `python scripts/qa_approved_identity.py`.

---

### Task 4: Full Automated Regression, Live Chrome Verification & Git Sync

**Files:**
- Modify: `docs/product/{README,FEEDBACK,PROGRESS,QA,SKILLS}.md`

- [x] Run full backend Node test suite (`node --test backend/test/*.test.js`).
- [x] Run headless Chrome verification across `320 / 390 / 768 / 1440` in Light & Dark themes, `prefers-reduced-motion: reduce`, and WebGL fallback; visually inspect screenshots.
- [x] Sync product docs, commit cleanly, and push to GitHub.
