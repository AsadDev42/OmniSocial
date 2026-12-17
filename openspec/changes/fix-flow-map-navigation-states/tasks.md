## 1. Chunk 1 — Git Safety, FLOW-MAP Lock & OpenSpec Contract
- [x] 1.1 Archive all 90 untracked Phase 3–7 WIP files safely on `wip/postiz-p3-p7-unwired-archive` (`cf7b741`)
- [x] 1.2 Create clean feature branch `feat/flow-map-core-fixes` from `1a1377b`
- [x] 1.3 Lock `FLOW-MAP.md` with all 7 Pre-Code Locks and owner approval
- [x] 1.4 Author and strictly validate `openspec/changes/fix-flow-map-navigation-states/`

## 2. Chunk 2 — Navigation Spine, Accounts/Connections Polish & Chrome Deduplication
- [x] 2.1 Remove `#overview-growth-card` nav-clone from Overview (`campaigns-ai.js`) (`V-20`)
- [x] 2.2 Clean up unused legacy keys in `app.js` `ACTIONS` registry (`V-19`) and duplicate chrome triggers (`V-03`..`V-06`) without breaking locked tests or IDs
- [x] 2.3 Surface inline provider connection summary & direct actions in `#s-accounts` while keeping `#connect` compatibility intact (`V-11`)
- [x] 2.4 Verify `npm test`, `workflow-gate --fast`, `qa_approved_identity.py`, and commit Chunk 2

## 3. Chunk 3 — One-Job-Per-Screen Cleanup
- [x] 3.1 Consolidate Compose UTM builder (`V-02`) and clean duplicate Compose/Library/Analytics jumps (`V-14`, `V-17`) safely within existing contract tests
- [x] 3.2 Consolidate the two stacked AI DM simulators in `#s-campaigns` into one unified Flow Simulator (`V-16`)
- [x] 3.3 Clarify single-home handoffs for Link-in-Bio (`#s-sites` ↔ `#s-library`, `V-10`) and CSV portability (`V-18`) without breaking existing storage/CSV tests
- [x] 3.4 Verify `npm test`, `workflow-gate --fast`, and commit Chunk 3

## 4. Chunk 4 — Four Mandatory States (`Empty`, `Loading`, `Error`, `Data`)
- [x] 4.1 Add explicit Empty, Loading (`aria-busy`), and Error (`role="alert"` + Retry) states to `whatsapp-inbox.js`
- [x] 4.2 Add explicit Loading (`aria-busy`) and Error (`role="alert"` + recovery) states to `contacts-crm.js`, `sites-funnels.js`, and `campaigns-ai.js`
- [x] 4.3 Add explicit Empty, Loading, and Error states to dynamic modules (`channel-connect.js`, `composer-rich.js`, `agents-hub.js`, `automations-ui.js`)
- [x] 4.4 Add regression tests locking 4-state coverage & commit Chunk 4

## 5. Chunk 5 — Live Click-Through QA (Desktop 1440px + Mobile 390px, Light & Dark)
- [x] 5.1 Serve app locally and click-test every nav destination, button, empty state, error state, and back path in real Chromium (1440px & 390px, Light & Dark)
- [x] 5.2 Fix any live UI/console/overflow/focus defect found during click-through (`agents-hub.js` unprompted static `404` on `/api/v1/openapi.json`)
- [x] 5.3 Bump `sw.js` (`r203`), run full `npm test` + `workflow-gate --fast` + `qa_approved_identity.py`, and commit Chunk 5

## 6. Chunk 6 — Incremental Phase 3–6 Wiring (From Archived WIP `cf7b741`)
- [x] 6.1 Wire Phase 3 (Media Storage + `media-routes.js` + `media-studio.js`) cleanly + pass `phase3-media-storage.test.js` & full suite
- [x] 6.2 Wire Phase 4 (Native OAuth Channels, Plugs & Live Analytics routes + adapters) cleanly + pass all `phase4-*.test.js` & full suite
- [ ] 6.3 Wire Phase 5 (Multi-Agent AI Studio `ai-routes.js` + `copilot-ui.js`) cleanly + pass `phase5-ai-studio.test.js` & full suite
- [ ] 6.4 Wire Phase 6 (Enterprise SSO/Billing/Notifications `enterprise-routes.js` + `i18n-rtl.js`) cleanly + pass `phase6-enterprise.test.js` & full suite (keeping Voice paused/opt-in per owner policy)
- [ ] 6.5 Final live browser click-through QA + full `workflow-gate --full` + `npm test` + clean commits
