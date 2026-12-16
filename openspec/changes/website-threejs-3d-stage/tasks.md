# Tasks

- [x] Author Spec-Kit artifacts (`.specify/`), OpenSpec change (`openspec/changes/website-threejs-3d-stage/`), Superpowers plan, and editable Draw.io diagrams (`docs/product/diagrams/`).
- [x] Validate OpenSpec change strictly (`openspec validate website-threejs-3d-stage --strict`).
- [x] Create `tools/three-stage/` build pipeline and bundle local zero-CDN `website/three-stage.js` + `vendor/three/LICENSE`.
- [x] Add `website/three-stage.css` and mount `#hero-3d-canvas` + `#studio-3d` with static fallback in `website/index.html`.
- [x] Register `./website/three-stage.css` and `./website/three-stage.js` in `sw.js` `WEBSITE_PROOF` and bump cache to `omnisocial-v41-r184`.
- [x] Run automated Node tests (`backend/test/website-threejs.test.js` + `578/578` backend suite), `scripts/qa_approved_identity.py`, and headless Chrome verification across `320 / 390 / 768 / 1440` in Light & Dark themes, reduced motion, and fallback states.
- [x] Update `docs/product/{README,FEEDBACK,PROGRESS,QA,SKILLS}.md` and record verified evidence separately from hosted/provider gates.
