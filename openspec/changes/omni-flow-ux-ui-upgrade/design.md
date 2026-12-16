# Design: OmniSocial Flow, UX, UI & 3D Stage Upgrade

## Architecture & File Boundaries

### 1. Public Website & Three.js Stage
- **`tools/three-stage/src/index.js` → `website/three-stage.js`:**
  - `initHeroBackdrop`: Skip mount when `window.innerWidth < 980`; render only a low-profile architectural floor perspective grid (`y = -2.35`) and subtle lower-margin depth accents strictly below the headline band.
  - `initStudioStage`: Add a 3D `selectedHalo` torus ring + `highlightChannel(index)` method wired to `[data-stage-channel]` legend chips. Selecting a channel enlarges its instanced node, frames it with the halo ring, dims sibling nodes slightly, and announces its platform character limit & publishing boundary in `#studio-3d-status`. Sync `#studio-3d-cta` (`href` + label) whenever mode changes (`calendar`, `channels`, `queue`, `outreach`).
- **`website/index.html`, `website/three-stage.css`, `website/website.js`:**
  - Add 1-click quick platform chips (`[data-try-platform]`) and live character progress bar (`#try-meter` using `data-dyn`) to `#try-form`.
  - Upgrade `#client-example` with connected 4-step numbered stepper (`data-step-state`), clickable step navigation, and live status pill (`#sample-status-pill`).
  - Upgrade `.home-workflows` into a 3-column Lucide-icon Bento grid (reusing `../vendor/design/lucide-nav.svg`).
  - Upgrade `#studio-3d` with 19-channel legend strip (`.studio-3d-channels`) and mode-synced `"Open in OmniSocial"` CTA (`#studio-3d-cta`).
  - Upgrade `.home-sequence` into a 3-column numbered step card grid and add a calm closing `.home-cta-band` above `.home-resource-links`.
- **`website/features-workflows.css` & `website/pricing.html`:**
  - Offset sticky `.workflow-nav` to `inset-block-start: 84px` below the sticky header.
  - Add a subtle annual savings badge on the Yearly toggle in `website/pricing.html`.

### 2. Browser Workspace Shell (`index.html < 70,000` LF bytes)
- **`tools/ui/layout.css` → `shadcn.css` (built via `npm run build --prefix tools/ui`):**
  - Reposition `#toast` to bottom-right on desktop (`left: auto; right: 24px; bottom: 24px;`) and above `#bottomnav` on mobile.
  - Style `.empty b, .empty strong` as distinct block titles with balanced vertical padding.
  - Style desktop `#s-entry` capability list compactly so `#entry-manual` and `#entry-start` stay well above `y + height < 725px`.
  - Style interactive Overview `.first-plan-steps` buttons, `.workspace-action-list` live count pills, Compose `.composer-quick-platforms` pills, sticky desktop `.composer-review` save dock, compact balanced `#q-toolbar`, and streamlined `#s-outreach` header links.
- **`app.js` & `workspace.js`:**
  - Zero byte bloat in `index.html` (remains `< 69,750` LF bytes): mount `#s-entry` capability lists and Compose 1-click platform quick pills progressively from `workspace.js`.
  - Make Overview's `.first-plan-steps` clickable steps (`Compose`, `Calendar`, `Queue`) with a `"Write your first post"` primary button inside `.queue-blank`.
  - Populate live `tabular-nums` count badges on `Post status` rows (`Open drafts`, `In review`, `Ready to publish`) during `renderDash()`.

### 3. Offline Cache & Contract Tests
- Bump `sw.js` `CACHE` to `omnisocial-v41-r185`.
- Extend `backend/test/website-threejs.test.js` with assertions for the 19-channel legend, `#studio-3d-cta`, `#try-meter`, `.home-cta-band`, and `omnisocial-v41-r185`.
