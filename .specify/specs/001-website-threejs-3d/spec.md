# Feature Specification: Website Three.js 3D Architectural Stage & Spec-Driven Planning Upgrade

**Feature Branch:** `main`
**Created:** 2026-12-17
**Status:** Approved for Implementation & Verification
**Constitution:** [`.specify/memory/constitution.md`](../../memory/constitution.md)
**OpenSpec Contract:** [`openspec/changes/website-threejs-3d-stage/`](../../../openspec/changes/website-threejs-3d-stage/proposal.md)

## 1. User Scenarios & Actor Journeys

### User Story 1 — First-Time Website Visitor Exploring OmniSocial (Priority: P1)
As a first-time visitor arriving on `website/index.html`, I want an interactive, refined Three.js 3D visual animation that demonstrates how OmniSocial connects one weekly planner to 19 social channels without cluttering the opening product proof or altering the white-first `shadcn/ui` design system.

- **Acceptance Criteria:**
  1. Opening viewport preserves the exact `<h1>` (`"Plan your social week. See what’s ready."`), single primary CTA (`"Try a draft"`), and visible Calendar proof screenshot (`y < 700` across `320 / 390 / 1440`), backed by a whisper-quiet Three.js architectural hero depth field (`aria-hidden="true"`, zero layout shift, zero extra height).
  2. Below `.home-workflows`, an interactive **Three.js 3D Multi-Channel Studio Stage** (`#studio-3d`) renders a matte 3D studio centerpiece surrounded by 19 channel nodes and floating isometric workflow cards synced to the active Light (`#ffffff` + `#6938dc`) or Dark (`#141415` + `#a78bfa`) theme.
  3. Switching the 4 accessible workflow mode buttons (**Week calendar**, **19 channels**, **Queue & review**, **Brand outreach**) smoothly morphs the 3D scene's orbital geometry and updates an `aria-live="polite"` plain-English explanation.
  4. Dragging horizontally/vertically over the 3D viewport orbits the sculpture smoothly with damping while leaving vertical wheel/touch page scrolling completely unobstructed.

### User Story 2 — Reduced-Motion, No-WebGL, and No-JS Visitor (Priority: P1)
As a visitor with `prefers-reduced-motion: reduce`, disabled WebGL, or disabled JavaScript, I want full readability, zero console errors, zero invisible content, and control over 3D motion.

- **Acceptance Criteria:**
  1. When `prefers-reduced-motion: reduce` is active, the hero 3D backdrop stays hidden/static and `#studio-3d` renders a crisp single static WebGL frame (zero continuous `requestAnimationFrame` loop) with the Pause/Play control starting in `"Play 3D motion"` (`aria-pressed="true"` for paused).
  2. Clicking **Pause 3D motion** / **Play 3D motion** halts or resumes the Three.js animation loop immediately.
  3. When WebGL initialization fails, loses context (`webglcontextlost`), or JavaScript is disabled, `#studio-3d` displays a clean, design-system-aligned static architectural SVG/DOM visual fallback with zero thrown errors.

### User Story 3 — Product Owner & Engineer Planning Future Features (Priority: P1)
As the product owner and engineering team, I want OmniSocial's workflow, specs, user flows, technical plan, and database schema documented visually and structurally using Superpowers, UI/UX Pro Max, OpenSpec, Spec-Kit, Draw.io, and Excalidraw so future increments stay consistent and regression-free.

- **Acceptance Criteria:**
  1. `.specify/` contains the Constitution, Feature Spec, Technical Plan, Data Model, and Tasks.
  2. `openspec/changes/website-threejs-3d-stage/` passes `openspec validate --strict` with explicit unchanged contracts.
  3. `docs/superpowers/plans/2026-12-17-website-threejs-3d-stage.md` provides exact file paths, interfaces, Global Constraints, Review Focus, and bite-sized TDD steps.
  4. `docs/product/diagrams/` provides editable `.drawio` diagrams for User Flows, Technical Architecture, and the verified 25-table SQLite ER schema.

## 2. Functional & Non-Functional Requirements

| ID | Requirement | Verification |
| --- | --- | --- |
| **FR-01** | Bundle Three.js locally with `esbuild` tree-shaking into `website/three-stage.js` (`vendor/three/LICENSE` included); zero external CDN requests. | CSP header check + blocked-origin browser audit |
| **FR-02** | Keep OmniSocial's active design system (`DESIGN-SYSTEM.md`, `design-tokens.css`, `shadcn.css`, `brand/*.svg`) 100% unchanged; 3D canvas reads live CSS custom properties and reacts to `#theme-toggle`. | `qa_press_website` token parity + Light/Dark visual captures |
| **FR-03** | Render subtle Three.js architectural backdrop inside `.home-intro` without shifting `#tour-calendar img` below `y = 700` or introducing horizontal overflow at `320 / 390 / 768 / 1440`. | Real Chromium geometry assertions |
| **FR-04** | Render interactive 4-mode Three.js 3D Studio Stage (`#studio-3d`) with `InstancedMesh` channel nodes, pointer drag orbit (no wheel capture), Pause/Play toggle, `IntersectionObserver` + `visibilitychange` auto-pause, and static fallback. | Interactive Chromium + reduced-motion + WebGL-fail checks |
| **FR-05** | Keep all 9 website detail pages (`features.html` .. `faq.html`) and main app (`index.html`) untouched by homepage 3D scripts (`index.html < 70,000` bytes). | `backend/test/website-threejs.test.js` + full Node test suite |
| **FR-06** | Cache `website/three-stage.css` and `website/three-stage.js` in `sw.js` `WEBSITE_PROOF` (non-blocking) and bump cache revision to `omnisocial-v41-r184`. | `sw.js` check + `cycle*.test.js` pass |

## 3. Out of Scope
- No changes to the app workspace (`index.html`, `app.js`, Calendar interior, backend APIs, or SQLite schema).
- No changes to `brand/*`, favicons, OG images, or `--press-*` / `--color-*` design tokens.
- No 3D scenes added inside the productivity planner workspace (3D is scoped exclusively to the public website homepage `website/index.html`).
- No paid services, external CDNs, or voice/audio features.
