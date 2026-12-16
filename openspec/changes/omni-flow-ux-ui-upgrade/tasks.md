# Tasks: OmniSocial Flow, UX, UI & 3D Stage Upgrade

## 1. Specification & Plan
- [x] Author OpenSpec proposal, design, delta spec, and Superpowers TDD plan.
- [x] Validate change with `openspec validate omni-flow-ux-ui-upgrade --strict`.

## 2. Website Flow, UX, UI & Three.js Stage
- [x] Refine `initHeroBackdrop` (desktop-only low horizon, zero headline overlap) and add `highlightChannel` + `selectedHalo` + mode CTA sync to `initStudioStage` in `tools/three-stage/src/index.js`.
- [x] Rebuild `website/three-stage.js` via `npm run build --prefix tools/three-stage`.
- [x] Update `website/three-stage.css`, `website/index.html`, and `website/website.js` (keeping `website/pricing.html` `#pricing.plans` and `website/features-workflows.css` aligned with `origin/main`).

## 3. App Workspace Flow, UX & UI
- [x] Update `tools/ui/layout.css` for `#toast`, `.empty`, `#s-entry`, `#s-dashboard`, `#s-composer`, `#s-queue`, `#s-outreach`, and website Bento/stepper/CTA styles; rebuild `shadcn.css` via `npm run build --prefix tools/ui`.
- [x] Update `app.js` for interactive Overview onboarding steps and live `Post status` numeric count badges.
- [x] Update `workspace.js` for progressive `#s-entry` capability checkmarks and Compose 1-click quick platform pills synced to `#p-platform`.
- [x] Bump `sw.js` cache to `omnisocial-v41-r187` and extend `backend/test/website-threejs.test.js`.

## 4. Verification, Visual Finish Gate & Live Deployment
- [x] Run `npm test --prefix backend` (585+ tests PASS) and `python scripts/qa_approved_identity.py` (PASS).
- [x] Run headless Chrome verification across `320`, `390`, `768`, `1440` (Light & Dark + reduced motion), visually inspect all rendered screenshots, and iterate on any defects.
- [x] Update `docs/product/{FEEDBACK,PROGRESS,QA}.md`, push branch, open PR, verify CI green, merge to `main`, and verify live on GitHub Pages.
