# Tasks: Spec-Driven Planning Upgrade & Website Three.js 3D Stage

**Branch:** `main`
**Plan:** [`plan.md`](plan.md) · **Superpowers TDD Plan:** [`docs/superpowers/plans/2026-12-17-website-threejs-3d-stage.md`](../../../docs/superpowers/plans/2026-12-17-website-threejs-3d-stage.md)

## Phase 1 — Spec-Kit, OpenSpec, Superpowers & Visual Diagrams
- [x] **T001** Audit codebase, live SQLite schema (`25` tables), website CSP, and QA invariants (`qa_press_website.py`, `qa_homepage_first_proof.py`, `qa_homepage_text_motion.py`, `qa_approved_identity.py`).
- [x] **T002** Run UI/UX Pro Max queries (`ux` + `landing`) and reconcile against locked `DESIGN-SYSTEM.md`.
- [x] **T003** Generate editable Draw.io diagrams (`docs/product/diagrams/{user-flows,technical-architecture,database-er}.drawio` + `README.md`) and interactive Excalidraw overview.
- [x] **T004** Author Spec-Kit foundation (`.specify/memory/constitution.md`, `.specify/specs/001-website-threejs-3d/{spec,plan,data-model,tasks}.md`).
- [x] **T005** Author strict OpenSpec change (`openspec/changes/website-threejs-3d-stage/{proposal,design,tasks}.md` + `specs/public-website/spec.md`) and validate with `openspec validate --strict`.
- [x] **T006** Author Superpowers implementation plan (`docs/superpowers/plans/2026-12-17-website-threejs-3d-stage.md`) and upgrade `tools/product-workflow/README.md`.

## Phase 2 — Tree-Shaken Local Three.js Build Pipeline (`tools/three-stage/`)
- [x] **T007** Create `tools/three-stage/{package.json,build.mjs,src/index.js}` with `three` + `esbuild` devDependencies, tree-shaking only used WebGL primitives into `website/three-stage.js` and copying MIT license to `vendor/three/LICENSE`.
- [x] **T008** Implement `initHeroBackdrop` and `initStudioStage` with theme sync, 4 workflow formations, pointer orbit without wheel hijack, Pause/Play toggle, `IntersectionObserver` + `visibilitychange` gating, `webglcontextlost` handling, and static DOM fallback.

## Phase 3 — Website Integration & Offline Cache (`website/`, `sw.js`)
- [x] **T009** Add `website/three-stage.css` strictly consuming existing `--color-*` / `--space-*` / `--radius-*` / `--font-sans` tokens without modifying `design-tokens.css` or `shadcn.css`.
- [x] **T010** Wire `#hero-3d-canvas`, `<section class="home-3d-studio" id="studio-3d">` (placed after `.home-workflows`), static fallback markup, `<link rel="stylesheet" href="three-stage.css">`, and `<script src="three-stage.js" defer></script>` into `website/index.html` while keeping all 9 detail pages untouched.
- [x] **T011** Add `./website/three-stage.css` and `./website/three-stage.js` to `sw.js` `WEBSITE_PROOF` and bump cache revision to `omnisocial-v41-r184`.

## Phase 4 — Two-Layer Verification, Docs Sync & Git Push
- [x] **T012** Run `node --test backend/test/website-threejs.test.js`, full `backend/test/*.test.js` suite (`578/578` PASS), `openspec validate website-threejs-3d-stage --strict` (PASS), and `python scripts/qa_approved_identity.py` (PASS).
- [x] **T013** Run real headless Chrome visual & behavioral QA on `website/` across `320`, `390`, `768`, `1440` in Light & Dark themes, `prefers-reduced-motion: reduce`, and WebGL fallback; visually inspected screenshots.
- [x] **T014** Sync `docs/product/{README,FEEDBACK,PROGRESS,QA,SKILLS}.md` with verified evidence, commit cleanly, and push to GitHub.
