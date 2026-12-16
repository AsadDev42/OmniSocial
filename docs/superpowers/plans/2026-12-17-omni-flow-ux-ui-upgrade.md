# Superpowers Implementation Plan: OmniSocial Flow, UX, UI & 3D Stage Upgrade

> **Worktree:** `c:\Users\ASAD\Documents\Omni Social\omni-v2-upgrade` (`feat/omni-flow-ux-ui-upgrade` off `origin/main` `d427ceb`)
> **Spec:** `openspec/changes/omni-flow-ux-ui-upgrade/`

## Locked Invariants (Must Pass Every Gate)
1. **Design Lock:** Keep `shadcn/ui` New York + vendored `Geist` + `#6938dc` / `#6634d9` / `#a78bfa` violet + `#141415` / `#19191b` Graphite dark mode.
2. **Brand Freeze:** Zero edits to `brand/*.svg`, favicons, install icons, OG images, or manifests (`python scripts/qa_approved_identity.py`).
3. **Calendar Lock:** Zero behavioral or interior layout edits to `#s-calendar`.
4. **CSP & Byte Budgets:** Strict `script-src 'self'; style-src 'self'`, zero inline `style=`/`on*=`, zero CDNs, `index.html < 70,000` LF bytes, `--press-*` tokens synced across all 10 `website/*.html` pages.
5. **Hero Proof Lock:** Exact `<h1>` `"Plan your social week. See what’s ready."` (7 `.home-motion-word` spans), single CTA link in `.intro-copy .row` (`"Try a draft"`), `#tour-calendar img` Monday item `y < 700` at `320/390/1440`, `#try-form` before `.home-workflows`, `#studio-3d` after `.home-workflows`.

## Execution Phases

### Phase 1: Website & Three.js 3D Stage Upgrade
1. `tools/three-stage/src/index.js`: Clean desktop-only architectural horizon backdrop; add `selectedHalo`, `highlightChannel(idx)` with channel limit/boundary copy, and `#studio-3d-cta` mode sync; rebuild `website/three-stage.js`.
2. `website/three-stage.css`: Hide `.hero-3d-layer` at `max-width: 980px`; style `.studio-3d-channels` 19-channel pill bar and `.studio-3d-cta` action button.
3. `website/index.html` & `website/website.js`:
   - Quick platform pills + `#try-meter` live progress bar in `#try-form`.
   - Numbered clickable 4-step stepper + `#sample-status-pill` in `#client-example`.
   - 3-card Lucide-icon Bento grid in `.home-workflows`.
   - 19-channel interactive legend + mode CTA in `#studio-3d`.
   - 3-column numbered process grid in `.home-sequence` + calm `.home-cta-band` closing card.
4. `website/features-workflows.css` & `website/pricing.html`: Sticky rail offset below header (`84px`) + annual savings badge on Yearly toggle.

### Phase 2: App Workspace Flow, UX & UI Upgrade
1. `tools/ui/layout.css` (compiled via `npm run build --prefix tools/ui` → `shadcn.css`):
   - Bottom-right non-blocking `#toast`.
   - Block-heading `.empty` states.
   - Compact `#s-entry` capability list (preserving `#entry-manual` and `#entry-start` `y + height < 725px` on 800px height).
   - Interactive Overview onboarding buttons + live `Post status` count badges.
   - Compose quick platform pill bar + clean single-border preview + sticky desktop `.composer-review` save dock.
   - Balanced `#q-toolbar` (fixing stretched `#q-workspace` select).
   - Streamlined `#s-outreach` context bar.
2. `app.js`: Interactive clickable `.first-plan-steps` + `"Write your first post"` CTA + live `Post status` numeric badges in `renderDash()`.
3. `workspace.js`: Progressive `#s-entry` capability list and Compose 1-click quick platform pills synced bidirectionally with `#p-platform`.
4. `sw.js` & `backend/test/website-threejs.test.js`: Bump cache to `omnisocial-v41-r185` and add contract assertions.

### Phase 3: Verification, Visual Finish Gate & Live Deploy
1. `openspec validate omni-flow-ux-ui-upgrade --strict`.
2. `npm test --prefix backend` (578+ tests PASS).
3. `python scripts/qa_approved_identity.py` (PASS).
4. Headless Chrome CDP full visual audit (`320 / 390 / 768 / 1440`, Light & Dark, reduced motion) covering all website sections, interactive 3D channel spotlight, and workspace screens — visually inspect every screenshot and iterate until zero HOLD items remain.
5. Update `docs/product/{FEEDBACK,PROGRESS,QA}.md`, push PR, wait for CI green, merge to `main`, verify live GitHub Pages deployment.
