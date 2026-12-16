# OmniSocial Project Constitution

> **Governance source of truth for Spec-Kit (`Constitution → Spec → User Flows → Technical Plan → Tasks`), synchronized with Superpowers, UI/UX Pro Max, OpenSpec, and OmniSocial's Design System (`DESIGN-SYSTEM.md`).**
> **Effective:** 2026-12-17

## Article I — Product Truth & Local-First Honesty

1. **Local-first by default:** The browser planner (`index.html`) MUST remain usable without signing in, without paid subscriptions, and without transmitting drafts to remote servers.
2. **Honest delivery boundaries:** "Ready" MUST NEVER be presented as "Published" or "Sent". Manual handoff, local preview sandboxes, simulated test checkouts, and verified provider delivery MUST remain explicitly distinct across UI, API, and marketing copy.
3. **Zero fabricated proof:** No invented customer metrics, no fake connected handles, no stock testimonials, and no zero-substitution for missing analytics or competitor values (unknown values stay `—`).
4. **Voice & audio hold:** Voice notes, phone agents, and paid audio APIs remain **ON HOLD** until explicitly reopened by the owner.

## Article II — Design System & Brand Identity Lock

1. **Design system is locked:** OmniSocial's active white-first `shadcn/ui` (New York) + vendored `Geist` typeface + single violet accent (`#6938dc` CTA / `#6634d9` light accent / `#a78bfa` dark accent) + calm Graphite dark mode (`#141415` / `#19191b`) MUST stay unchanged.
2. **Approved brand assets are frozen:** All files hashed in `docs/product/APPROVED-BRAND.sha256` (rounded L+dot wordmarks, icons, favicons, manifests, and companion copies) MUST pass `python scripts/qa_approved_identity.py` byte-for-byte.
3. **Calendar interior protection:** Existing Calendar grids, date pickers, drag-to-move conflict guards, and mobile date-to-Queue paths MUST remain intact across navigation or marketing updates.
4. **Anti-slop craft standard:** Zero neon glows, zero purple radial washes, zero emoji chrome, zero uppercase tracked eyebrow labels, zero hype filler copy (*seamlessly, leverage, unlock, elevate, supercharge*), and shared semantic tokens (`--color-*`, `--press-*`, `--ui-*`) everywhere.

## Article III — Strict Security, CSP & Engineering Budgets

1. **Strict same-origin CSP:** All HTML pages MUST enforce `default-src 'self'; script-src 'self'; style-src 'self'; object-src 'none'`. Zero third-party runtime CDNs (fonts, icons, or WebGL libraries such as Three.js MUST be vendored or tree-shake-bundled locally under same-origin paths with MIT/open-source licenses recorded).
2. **Zero inline styles or handlers:** `style=` attributes and `on*=` attributes are banned. Dynamic visual writes use CSSOM allowlists only.
3. **HTML byte budget:** `index.html` LF byte size MUST stay strictly under `70,000` bytes.
4. **Offline resilience:** Every live public and app asset MUST be versioned in `sw.js` (`omnisocial-v41-r*`). Non-critical website proof/3D scripts live in `WEBSITE_PROOF` so they never block core app-shell installation.

## Article IV — Accessibility & Inclusive Motion

1. **WCAG 2.2 AA contrast & targets:** Text contrast `>= 4.5:1` and control-border contrast `>= 3.0:1` in both Light and Dark themes. Desktop targets `>= 24px` (`>= 32px` links/controls); mobile / coarse-pointer targets `>= 44px`.
2. **Keyboard & focus parity:** Every interactive control exposes a visible `:focus-visible` ring (`2px solid var(--color-accent)`), semantic ARIA roles, and sequential heading hierarchy (`h1 → h2 → h3`).
3. **Motion safety (WCAG 2.2.2 & 2.3.3):** Every animated surface—including Three.js 3D WebGL scenes—MUST:
   - Respect `@media (prefers-reduced-motion: reduce)` immediately (render static frame / pause animation loop).
   - Provide an explicit **Pause / Play** accessible toggle button (`>= 44px`).
   - Never hijack page scroll (`wheel`/`touch-action: pan-y` preserved).
   - Provide a readable static DOM/SVG fallback when WebGL is unavailable or JavaScript is disabled.

## Article V — Spec-Driven Workflow & Two-Layer QA

1. **Required planning pipeline before code:**
   - **Skill Router** selects exact domain skills (never guesses).
   - **Superpowers** defines actor journeys, failure modes, and bite-sized TDD plans (`docs/superpowers/plans/`).
   - **UI/UX Pro Max** validates UX, accessibility, and motion patterns reconciled against `DESIGN-SYSTEM.md`.
   - **Spec-Kit** maintains the Constitution, Feature Specs, Technical Plans, Data Model, and Tasks (`.specify/`).
   - **OpenSpec** locks behavioral deltas (`openspec/changes/<change>/`) validated with `--strict`.
   - **Draw.io & Excalidraw** maintain visual user flows, technical architecture, and SQLite ER diagrams (`docs/product/diagrams/`).
2. **Two-Layer QA before completion:** Every change requires separate **Product QA** (real visitor/operator end-to-end journeys across `320 / 390 / 768 / 1440` in Light & Dark themes) and **Technical QA** (Node test suite, CSP/zero-CDN check, contrast/a11y, identity freeze, and clean Git status).
