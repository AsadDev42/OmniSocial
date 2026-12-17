# Design: Flow Map Lock, Single-Home Navigation, 4 Screen States & Incremental Phase 3–6 Wiring

## Architecture Approach

1. **Contract-Safe Consolidation:** OmniSocial has 744 passing regression tests and strict static budgets (`index.html < 70,000` LF bytes, strict CSP with zero inline styles or handlers). Every navigation or screen-job cleanup checks existing regression tests (`backend/test/frontend-regression.test.js`, `backend/test/cycle*.test.js`, `scripts/qa_*.py`) before modifying DOM IDs so no existing data persistence, keyboard shortcut, or security invariant regresses.
2. **Single-Home Action Ownership:**
   - **Overview (`#s-dashboard`)** stays focused on daily priorities (Next in queue, Post status, Workspace rollup, Onboarding, Follow-ups due, Followers). Remove `#overview-growth-card` (`campaigns-ai.js`) so Overview stops duplicating sidebar navigation.
   - **Accounts (`#s-accounts`)** surfaces connection summary + quick actions cleanly while preserving `#connect` deep-link compatibility and existing backend connection flows.
   - **Campaigns & AI (`#s-campaigns`)** consolidates the two stacked AI DM simulators (`#flow-sim-form` and `#ai-sandbox-form`) into a single multi-turn simulator with quick-scenario buttons (`Try pricing DM`, `Try STOP`, `Try escalation`).
   - **Analytics (`#s-analytics`)** keeps one header `Record metrics` anchor plus empty-state CTA, removing redundant inline jumps.
   - **Compose (`#s-composer`)** keeps the live-preview `#utm-builder-form` as the single UTM builder, replacing the legacy `window.prompt` / `askPrompt` `addUtm` duplicate, and links cleanly to Accounts/Team without cloning creation forms.
   - **Library (`#s-library`) / Sites (`#s-sites`) / Settings (`#s-settings`)** respect clean job ownership while keeping every existing backup, CSV import/export, and Link-in-Bio data store (`sm-bio`, `sm-posts`, `sm-outreach`) 100% lossless and reachable.
3. **Unified 4-State UI Contract (`Empty`, `Loading`, `Error`, `Data`):**
   - **Empty:** Uses `.empty` container with clear plain-English heading, explanation, and 1 primary action CTA (never a blank container).
   - **Loading:** Sets `aria-busy="true"` on the active region with a visible non-layout-shifting status/skeleton element cleared in `finally`.
   - **Error:** Renders a `role="alert"` inline banner with plain-English cause and an explicit `Retry` or recovery action button (never silent catch blocks or raw Roman Urdu backend strings).
   - **Data:** Existing locked `shadcn/ui` + Geist + Lucide components.
4. **Incremental Phase 3–6 Wiring (Chunk 6):**
   - Each archived Phase 3–6 module from `wip/postiz-p3-p7-unwired-archive` (`cf7b741`) is checked out selectively, wired into `backend/src/app.js` (routes) and `channel-connect.js` `PARITY_MODULES` + `sw.js` (frontend, keeping `index.html` untouched/under budget), verified against its phase test suite AND the full 744+ regression suite, and committed individually.
   - Voice (`voice-copilot.js`, `voice-bridge.js`, `tools/voice-agents/`, `vendor/voice/`) stays excluded/paused unless explicitly unpaused by the owner.
