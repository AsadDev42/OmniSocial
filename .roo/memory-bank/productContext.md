# OmniSocial Product Context (RooFlow Memory Bank)

- **Product**: OmniSocial — local-first, privacy-respecting social media studio for creators and agencies (Pixel2Tech studio workspace).
- **Approved Brand & Design System (LOCKED — Do NOT Change)**:
  - Tokens live in `design-tokens.css` (primitive → semantic → component layers) and theme surface extensions in `walkthrough-2026-12-21.css`.
  - Brand accent: OmniSocial Violet (`#6d28d9` / `#6938dc` light, `#8b5cf6` dark), lavender tint (`#efe9ff` / `--bu-violet-bg`), light daylight neutral (`#f7f7f5` / `#ffffff`), dark graphite (`#141415` / `#19191b` / `#232325`).
  - System sans typography (`system-ui, -apple-system, "Segoe UI", Roboto`), 4pt Carbon spacing scale, approved wordmarks (`brand/omnisocial*.svg`), favicons, and `manifest.webmanifest`.
- **Core Product Contracts**:
  - Zero feature removals across releases.
  - Strict CSP: zero inline `style="..."` or `on*=` attributes, zero CDN URLs.
  - `index.html` hard budget: `< 70,000` LF bytes (`67,755` at `v106`).
  - Honest local/demo messaging: never pretend local/demo replies were sent live to Meta/YouTube without a connected backend account.
  - Forced-update lockstep (`FORCED-UPDATE.md`): `version.json`, `update-check.js`, `sw.js`, `index.html`, `docs/product/diagrams/technical-architecture.drawio`, `FORCED-UPDATE.md`.
