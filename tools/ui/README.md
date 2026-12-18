# Shared UI build

Run `npm ci --prefix tools/ui` and `npm run build --prefix tools/ui` from the repository root. Commit the generated entry section in index.html, shadcn.css, and the Geist and Lucide assets in vendor/design. Static hosting needs no Node process.

The five components come from the [shadcn/ui New York registry](https://ui.shadcn.com/r/styles/new-york-v4/button.json) with a local cn import. The same registry paths supply input, textarea, badge and card. See LICENSE-shadcn.md and LICENSE-tailwindcss.txt. `registry.tsx` renders the entry markup and extracts paint utilities for existing HTML controls. Tailwind compiles them against theme.css. Layout rules follow in layout.css. The browser keeps native forms, events, hidden states and existing application scripts. React runs during the build only.

When adding a generated asset, update sw.js and rerun scripts/qa_design_system.py and scripts/qa_release_candidate.py with CHROMIUM_PATH pointing to Chromium.

### Workspace surfaces

Edit the shared color, spacing, radius, touch and font values in design-tokens.css at the repo root. The Tailwind theme maps component radii to those variables. Edit components/overview.tsx for dashboard cards and queue actions and registry.tsx for the entry screen. Run `npm run build --prefix tools/ui` from the root. The static output needs no React runtime. Preserve the section IDs, data attributes and dashboard mount points used by app.js and workspace.js.
