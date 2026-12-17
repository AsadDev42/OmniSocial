# Change: Enforce OmniSocial Flow Map, Single-Home Navigation, 4 Screen States & Incremental Phase 3–6 Wiring

## Why

A full disk audit of OmniSocial (`FLOW-MAP.md`, `docs/product/ACTION-INVENTORY.md`) confirmed that while the existing 744 backend tests pass, core user flows suffer from structural drift that breaks predictability across screens:
- **Navigation and duplicate-home friction:** Accounts (`#s-accounts`) and hidden Connections (`#s-connect`) split account management across two full search/filter/list screens (`V-11`); `#overview-growth-card` duplicates 5 sidebar nav links on Overview (`V-20`); chrome utilities (Theme, Shortcuts, Export, Footer) are duplicated (`V-03`..`V-06`); `8` unused keys remain in `ACTIONS` (`app.js`); and `index.html` has only `312` bytes remaining under its `70,000`-byte LF budget.
- **One-job-per-screen violations:** `#s-library` duplicates Link-in-Bio CRUD from `#s-sites` (`V-10`), splits Media Links from uploaded assets (`V-13`), and hosts detached Posts/Outreach CSV controls (`V-18`); `#s-composer` duplicates Add Account (`V-01`), legacy prompt UTM (`V-02`), and Add Local Assignee (`V-08`); `#s-campaigns` stacks two AI DM simulators (`V-16`); and `#s-analytics` repeats `Record metrics` jumps (`V-17`).
- **Missing 4-state screen coverage:** Eight frontend modules (`whatsapp-inbox.js`, `contacts-crm.js`, `sites-funnels.js`, `campaigns-ai.js`, `channel-connect.js`, `composer-rich.js`, `agents-hub.js`, `automations-ui.js`) lack explicit Empty, Loading (`aria-busy`), and/or Error (`role="alert"` + recovery action) states.
- **Unwired Phase 3–7 batch:** 90 Phase 3–7 files (`11,734` frontend lines + `7` unmounted backend route files) were left untracked and unwired on disk. They have been archived on `wip/postiz-p3-p7-unwired-archive` (`cf7b741`) so core navigation/state fixes land cleanly first, followed by incremental Phase 3–6 wiring (keeping Voice/Audio paused/opt-in).

## What Changes

- **Chunk 1 (Map & Spec Lock):** Archive Phase 3–7 WIP on `wip/postiz-p3-p7-unwired-archive`, lock `FLOW-MAP.md`, and establish this strict OpenSpec contract on branch `feat/flow-map-core-fixes`.
- **Chunk 2 (Navigation Spine & Single-Home Accounts):** Unify Accounts & Connections cleanly so `#accounts` surfaces direct connection controls and `#connect` routes cleanly without duplicate dead chrome; remove `#overview-growth-card` nav-clone (`V-20`), deduplicate chrome triggers (`V-03`..`V-06`) while keeping contract IDs intact, remove stale unused `ACTIONS` entries, and preserve `index.html < 70,000` LF bytes.
- **Chunk 3 (One Job Per Screen):** Deduplicate Compose controls (`V-02` legacy UTM, link-only jumps preserving required contract IDs where tests assert them), consolidate the two stacked AI DM simulators in Campaigns (`V-16`), trim redundant Analytics `Record metrics` anchors (`V-17`), unify Library/Sites/Settings CSV & Link-in-Bio ownership cleanly without breaking data round-trips or existing backup/CSV contracts.
- **Chunk 4 (4 Mandatory States Per Screen):** Standardize visible Empty (message + primary CTA), Loading (`aria-busy` + accessible status/skeleton), and Error (`role="alert"` + clear cause + Retry/recovery CTA) states across all core screens and dynamic frontend modules (`whatsapp-inbox.js`, `contacts-crm.js`, `sites-funnels.js`, `campaigns-ai.js`, `channel-connect.js`, `composer-rich.js`, `agents-hub.js`, `automations-ui.js`).
- **Chunk 5 (Live Click-Through QA):** Verify every desktop (`1440×900`) and mobile (`390×844`) nav item, button, back/return path, and 4-state UI in Light & Dark modes, plus full `npm test`, `qa_approved_identity.py`, and `workflow-gate --full`.
- **Chunk 6 (Incremental Phase 3–6 Wiring):** Wire verified Phase 3–6 backend routes (`media`, `oauth`, `plugs`, `live-analytics`, `ai`, `enterprise`) and frontend modules (`media-studio.js`, `copilot-ui.js`, `i18n-rtl.js`) cleanly one slice at a time with full 4-state UI, `sw.js` precache sync, and end-to-end tests while keeping Voice/Audio paused/opt-in per owner policy.

## Explicitly Unchanged Surfaces

- Approved OmniSocial logo, wordmarks, favicons, and manifests (`13` frozen assets verified by `scripts/qa_approved_identity.py`).
- Existing `#s-calendar` interior layout, date picker, drag-to-move/slot behavior, and 3×3 feed grid.
- Locked white-first `shadcn/ui` + Geist + violet design system (`DESIGN-SYSTEM.md`, `design-tokens.css`, `tools/ui/layout.css` → `shadcn.css`).
- Strict same-origin CSP (`script-src 'self'`, `style-src 'self'`, zero inline styles/handlers, zero external CDNs).
- Public marketing site (`website/*`) unless separately scoped.
- Voice & audio generation remains paused/opt-in per `docs/product/FEEDBACK.md`.
