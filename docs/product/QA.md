# Product and technical QA

## Dec 22 — GSD v106 Full Audit-Fix Remediation (`omnisocial-v106`)

- **Gate verdict:** **PASS (Local Disk + Empirical Chromium + CI Gate 7/7)** — zero features removed; every empirically detected mobile overlap, mobile text cutoff, dark-mode contrast bug, CI identity break, mobile bundler crash, stale forced-update bug, and Critical/High `/api/complete` + `native-engine` security bug remediated and verified on disk.
- **Empirical Headless Chromium Audit (`320×568`, `360×800`, `390×844` Light & Dark, `phone-shell` `980×1700`, `768×1024`, `1440×900` Light & Dark across all 18 sections + `#more-sheet` + `#notif-panel`):**
  - Overlaps: `176 → 0` (`320px`), `176 → 0` (`360px`), `150 → 0` (`390px`), `190 → 0` (`phone-shell`), `167 → 0` (`768px`), `137 → 0` (`1440px`).
  - Mobile text cutoffs: `24 → 0` (`320px`), `10 → 0` (`360px`), `3 → 0` (`390px`), `25 → 0` (`phone-shell`), `4 → 0` (`768px`).
  - Dark-mode contrast failures: `175 → 0` (`390-dark` & `1440-dark`).
  - Console/CSP errors: **`0`**. Screenshots visually inspected across Inbox, Comments, Calendar, Composer, Dashboard, WhatsApp, and Team.
- **Disk gates:**
  - `node scripts/workflow-gate.mjs --ci`: **`7/7` PASS** (`41` JS/MJS syntax OK, `15` HTML strict CSP clean, `index.html = 67,755 / 70,000` LF bytes, `51` SW precache assets, `3` valid Draw.io XMLs synced to `sw.js v106`, `13` frozen brand assets + `2` manifests pass `qa_approved_identity.py`, `37` public channel catalog parity, `310/310` OpenSpec strict).
  - `node mobile/bundle.mjs`: **PASS** (`49` shell assets staged cleanly).
  - `npm run smoke:carousel-release --prefix backend`: **PASS**.
  - `whatsapp-tool`: **0 TypeScript errors**, **`247/247` Vitest** across `18/18` files.
  - `backend`: new `backend/test/gsd-security-hardening.test.js` (`5/5` PASS) plus `gis-qa-integrity`, `model-qa`, `frontend-regression`, `manual-copy-contract`, `cycle6`, `cycle14`, `cycle15`, `cycle22`, `cycle37`, `complete`, `chunk-b`, `native-engine`, `whatsapp-email`, `wiring`, `mailer-store` all passing (`19` pre-existing legacy `64a4794` rewrite-drift tests for intentionally unwired modules / removed Campaigns remain honestly open as documented in `FEATURE-GAP.md`).
- **Boundaries:** Live hosted backend deployment, real Meta/SMTP/OAuth provider credentials, and physical iOS/Android hardware remain separate staging/production gates.

## Dec 17 — Windows Meta Inbox CI recovery

[Reproduction and verification](QA-WINDOWS-META-INBOX-CI.md) documents the reply-journal cleanup and SQLite startup-lock fixes against `bdbc796`. Focused local Windows checks pass 21/21 and the workflow gate passes 6/6. GitHub Node 24 and real provider verification remain separate.

## Dec 17 — Remaining Deferred Findings Remediation: RC-6 & RC-10 (`omnisocial-v41-r199`)

- **Gate verdict:** **PASS** — closed the final 2 deferred High workflow findings (`RC-6` explicit `POST /api/queue/:postId/resolve-hold` operator hold resolution; `RC-10` end-to-end WhatsApp reply `Idempotency-Key` deduplication and non-blocking `POST /webhooks/whatsapp` post-persistence async dispatch with graceful shutdown drain) and synced `docs/workflows/DISCOVERY-AUDIT.md`, `REGISTRY.md`, `WORKFLOW-scheduled-publishing.md`, `WORKFLOW-whatsapp-shared-inbox-and-companion.md`, `sw.js`, and `technical-architecture.drawio` (`r199`).
- **Disk verification:** `npm test --prefix backend` (**`626/626`** passed, `0` failed, including `WF-RC6` & `WF-RC10`); `whatsapp-tool` (`npm run build -w @wat/shared && npm run typecheck && npm test`: **`0` TypeScript errors**, **`231/231`** Vitest tests passed across `17/17` files including `WF-RC10A` & `WF-RC10B`); `npm run smoke -w @wat/api` (**PASS**); `npm run smoke:carousel-release --prefix backend` (**PASS**); `node scripts/workflow-gate.mjs --ci` (**`6/6`** passed; `23` JS/MJS parsed, `15` HTML pages clean, `index.html = 69,639 / 70,000` LF bytes, `87` SW assets, `3` Draw.io XML valid, `13` frozen identity assets, `163/163` OpenSpec strict).
- **Protected surfaces & boundaries:** Approved logos/favicons, Calendar layout, `website/pricing.html` `#pricing.plans`, white-first `shadcn/ui` tokens, `index.html`, and Voice & Audio hold policy remain untouched. Live Meta Cloud API webhooks, hosted Postgres/Node deployments, and physical Safari/iOS devices remain separate staging/production gates.

## Dec 17 — 3-Pillar Independent Audit (GIS QA, Model QA Pass #2 & Workflow Architect 75/75, `omnisocial-v41-r198`)

- **Gate verdict:** **PASS** — full consolidated report in [`QA-TRIFECTA-AUDIT-2026-12-17.md`](QA-TRIFECTA-AUDIT-2026-12-17.md). Closed `2` Critical, `7` High, `2` Major, and `2` Medium findings across GIS schema/CRS/diagrams, AI grounding/OCR/payment replay/analytics parity, and Direct Publisher SSRF/scheduler/ops workflows; reduced Workflow Registry `Missing` count from **`12` → `0` (`75/75` Approved)**.
- **Disk verification:** `npm test --prefix backend` (**`624/624`** passed, `0` failed); `whatsapp-tool` (`npm run build -w @wat/shared && npm run typecheck && npm test`: **`0` TypeScript errors**, **`229/229`** Vitest tests passed across `17/17` files); `npm run smoke:carousel-release --prefix backend` (pass); `python scripts/qa_approved_identity.py` (`13` frozen assets, `15` pages, `2` manifests); `openspec validate --all --strict` (**`163/163`**); `node scripts/workflow-gate.mjs --ci` (**`6/6`** passed; `23` JS/MJS parsed, `15` HTML pages clean, `index.html = 69,639 / 70,000` LF bytes, `87` SW assets); Draw.io topology check (`database-er.drawio`: `70` verts/`25` edges, `technical-architecture.drawio`: `14`/`8`, `user-flows.drawio`: `19`/`16` — `0` overlaps, `0` child overflows, `0` dangling edges).
- **Protected surfaces & boundaries:** Approved logos/favicons, Calendar layout, `website/pricing.html` `#pricing.plans`, white-first `shadcn/ui` tokens, `index.html`, and Voice & Audio hold policy remain untouched. Live third-party provider credentials, hosted Postgres/Node deployments, and physical Safari/iOS devices remain separate staging/production gates.

## Dec 17 — Live browser & GIS QA re-audit verification (`omnisocial-v41-r196`)

- **Live browser audit (`https://asaddev42.github.io/OmniSocial/website/` & `/OmniSocial/`):** Verified `0` console errors and `0` failed network requests (`20/20` on website, `37/37` on app), live `#studio-3d` WebGL CanvasTexture cards & orbital beads aligned cleanly across all 4 modes, Pause/Play toggle, and Light/Dark themes. Identified and fixed two reproducible layout defects: (1) `1024px–1027px` website header horizontal overflow clipping `"Open OmniSocial"` (`website/editorial.css` `@media (min-width: 981px) and (max-width: 1120px)`), and (2) `1280×900` Split Studio Compose `Account` `<select>` truncation (`workspace.css` `@container(max-width:32rem)` + `minmax(12.5rem, 1.35fr)`), plus synced `technical-architecture.drawio` to `sw.js r196` and added regression locks in `backend/test/gis-qa-integrity.test.js`.
- **Full-stack verification:** `node scripts/workflow-gate.mjs --ci` (`6/6` pass; `15` HTML pages, `index.html = 69,639/70,000` LF bytes, `87` SW assets, `13` frozen brand assets, `163/163` OpenSpec strict), `npm test --prefix backend` (`620/620` pass), `npm run smoke:carousel-release --prefix backend` (pass), `whatsapp-tool` Vitest (`227/227` pass across `17/17` files), `25/25` SQLite ER tables with `0` diagram topology errors, and `28/28` temporal CRS tests.

## Dec 17 — Unified Workflow Architect audit & cross-stack verification (`omnisocial-v41-r193`)

- **Gate verdict:** **PASS** — all 75 discovered workflows indexed in the unified 4-view registry (`docs/workflows/REGISTRY.md`) alongside `docs/workflows/DISCOVERY-AUDIT.md` and 11 build-ready workflow specs (`docs/workflows/WORKFLOW-*.md`); every Critical/High workflow reliability, RBAC, transaction, and state-machine defect found across both workflow audit passes is fixed and locked with automated regression tests.
- **Disk verification (merged `r193` tree combining `r189` + PR #119 `r190` + EvidenceQA `r191` + PR #118 `r192` + Workflow Architect remediation):**
  - `npm test --prefix backend`: **`619/619` passed** (`0` failures, including all 21 workflow regression tests across `backend/test/workflow-architect-fixes.test.js` `WF-A1`–`WF-D2` and `backend/test/workflow-audit-fixes.test.js` `WA-01`–`WA-09`, plus `workflow-optimization.test.js` and `frontend-regression.test.js`).
  - `whatsapp-tool` (`npm run build -w @wat/shared && npm run typecheck && npm test`): **`0` TypeScript errors** across `@wat/shared`, `@wat/api`, `@wat/web`; **`227/227`** Vitest tests passed across `17/17` files (including both `workflow-architect-fixes.test.ts` 5/5 and `workflow-audit-fixes.test.ts` 5/5).
  - Release & lock gates: `npm run smoke:carousel-release --prefix backend` passed; `openspec validate --all --strict` passed (`163/163`); `python scripts/qa_approved_identity.py` passed (`13` frozen assets, `15` pages, `2` manifests); `node scripts/workflow-gate.mjs --ci` passed **`6/6`** (`23` JS/MJS files parsed, `15` HTML pages clean, `index.html = 69,639 / 70,000` LF bytes, `87` SW assets verified).
- **Honest scope boundary:** Automated verification ran against local disk, disposable SQLite/in-memory stores, and local HTTP mock providers; real hosted production databases, third-party OAuth/API credentials, live WhatsApp Cloud API delivery, and physical Safari/iOS checks remain separate staging/production gates.

## Dec 17 — Independent EvidenceQA verification & live release (`omnisocial-v41-r191`)

- **Independent EvidenceQA visual + interactive sweep (Playwright + local Chrome across 110 page/viewport/theme checks + merged-tree re-verification):**
  - Audited all 14 public/support pages (`website/{index,features,platforms,publishing,automation,pricing,compare,faq,roadmap,changelog}.html`, `{help,privacy,terms,404}.html`) and all 15 app workspace sections (`Entry`, `Overview`, `Compose`, `Queue`, `Calendar`, `Library`, `Contacts`, `Outreach`, `WhatsApp`, `Analytics`, `Competitors`, `Campaigns`, `Sites`, `Accounts`, `Team`, `Settings`) across Desktop (`1440×900`), Tablet (`768×1024`), Mobile (`390×844`), and Narrow (`320×568`) in Light and Dark themes.
  - **Reproducible defects caught and fixed:** (1) App `#toast` occluded `#add-post-btn` on Desktop Compose and clipped off-screen when `width: max-content` clashed with `shadcn.css` `max-width: none` on Mobile -> fixed across `app.css`/`shadcn.css` (`overlapsBtn: false`, `overlapsBar: false`, `clearancePx: 21`; mobile toast `358px` inset cleanly inside `390px`, `0px` overflow); (2) Mobile website controls (`.mc-pf-btn` 30px, `.mc-strip-more` & `.try-quick-pills button` 34px, mobile header/tour/Enlarge/demo-tab/`.studio-3d-channels button` 36px, `.tagbtn` 38px) fell below Article IV.1's `44px` touch target minimum -> raised to `>= 44px` in `website/editorial.css` (`0` sub-44px controls across all 7 key website pages at `390px` and `320px`; `320px` header right edge `310 <= 320`; locked `#pricing.plans` untouched).
  - **Interactive behavior verified:** Website theme toggle, hero tour tabs, platform strip -> `#try-form` sync, `#studio-3d` WebGL canvas + mode switch + Pause/Play toggle, FAQ accordion, Platforms search, mobile menu open/close, App `Use local planner` -> Compose draft save -> reload -> Queue persistence, Notifications popover (`#header-notif-menu`), Profile popover + in-app Dark theme toggle (`#header-profile-menu`), Command palette (`Ctrl+K`), and Mobile `More` workspace menu all passed with `0` console/page/network errors (except intentional GitHub Pages `/OmniSocial/...` paths on local `404.html`).
- **CI disk gates (post-merge):** `npm test --prefix backend` (`591/591`, including `frontend-regression.test.js`, `audit-security-fixes.test.js`, `model-qa.test.js`, `gis-qa-integrity.test.js`, `website-threejs.test.js`), `npm run smoke:carousel-release --prefix backend` (pass), `whatsapp-tool` typecheck + Vitest (`217/217`), `python scripts/qa_approved_identity.py` (`13` assets / `15` pages / `2` manifests), `openspec validate --all --strict` (`162/162`), and `index.html` LF size `69,639` bytes (`< 70,000`). Untested boundaries: physical iOS/Safari hardware, NVDA/VoiceOver AT pass, and live provider OAuth delivery.

## Dec 17 — End-to-end flow, UX, UI & interactive 19-channel 3D studio verification (`omnisocial-v41-r188`)

- **Product QA (headless Chrome visual finish gate across 15 rendered captures):** Verified combined Metricool-inspired public website + interactive 19-channel 3D studio + PR #117 anti-boxy de-nesting + workspace flow upgrades across desktop (`1440×900` & `1440×800`) and mobile (`390×844` & `320×800`) in Light and Dark themes (`28/28` assertions, `0` console/page exceptions, `0` horizontal overflow). Confirmed unobstructed desktop hero 3D horizon (`mondayY = 419 < 700`) and `display: none` hero 3D on mobile; confirmed interactive 1-click platform switcher synced with `.mc-platform-strip` + live `#try-meter` bar (`5%` Instagram → `41%` X), clickable 4-step `#client-example` stepper + live status pill + Instagram SVG mark, interactive 19-channel `#studio-3d` spotlight halo + mode CTA, calm closing `.home-cta-band`, and locked `pricing.html` `#pricing.plans`. In the app workspace, confirmed `#s-entry` capability checkmarks + `48×48` icon badge fit well above `725px` (`577px` desktop, `571px` at `320×800`), Overview interactive onboarding buttons + live `Post status` count badges, Compose 6 quick platform pills + above-the-fold docked `"Add to queue"` (`bottom = 885px` on `900px` height with unobstructed `#p-text`), Queue `#q-workspace` tightened to `168px`, non-blocking `#toast`, and untouched `#s-calendar`.
- **Technical QA:** `npm run build --prefix tools/three-stage` (`572,425` B) and `npm run build --prefix tools/ui` succeeded (`index.html` = `69,639` LF bytes, `< 70,000`); `openspec validate --all --strict` passed (`162/162`); `python scripts/qa_approved_identity.py` passed (`13` assets, `15` pages, `2` manifests); `npm test --prefix backend` passed **`588/588`** tests including `backend/test/audit-security-fixes.test.js`, `backend/test/model-qa.test.js`, `backend/test/gis-qa-integrity.test.js`, and extended `backend/test/website-threejs.test.js` assertions (`omnisocial-v41-r188`). Physical Safari/iOS WebGL, screen-reader AT, and live third-party provider publishing remain separate verification gates.

## Dec 17 — Metricool-inspired public website redesign & platform logos verification (`omnisocial-v41-r186`)

- **Product QA (headless Chrome on local static server `127.0.0.1:4173`, 16 screenshots visually inspected):**
  - **Homepage (`1440×900` Light/Dark, `981×900`, `390×844`, `320×844`):** Confirmed `#home-title` and `.home-title-detail` match identically (`52px / 600 / 56.16px` desktop; `29.64px` mobile), `.mc-platform-strip` renders all 10 logo chips + `All 19 channels` on 1 single row (`top: 728`, `[11]`), `26/26` `svg.pf-icon` elements render non-zero, `.home-proof picture img` sits at `y = 85` desktop (`ratio = 1.4222`, exact `1280:900`) and `y = 424` mobile (`< 470`), `#panel-calendar` wraps `[7]` (`1440px`), `[4,3]` (`981px`), and `[2,2,2,1]` (`390px` & `320px`), Dark Mode Orchid Bento chips (`rgb(247,244,252)` on `rgba(255,255,255,0.12)`) and dark-surface platform SVGs stay crisp, and `320px` header fits (`Open app` right edge `310 <= 320`).
  - **End-to-end visitor flows:** Clicking `LinkedIn` in `.mc-platform-strip` updates `#try-platform` (`"LinkedIn Profile"`), `aria-pressed="true"`, and `#try-card` SVG (`platform-icons.svg#linkedin`); submitting `#try-form` transfers the draft to `../index.html#composer` (`Use local planner` -> `#p-platform === "LinkedIn Profile"`, exact `#p-text` preserved). `platforms.html` search (`"YouTube"` -> `1`, clear -> `19`) and `TikTok` `Preview caption` handoff (`?preview=TikTok#try-form`), `features.html` tab switching (`#replies`), `pricing.html` Monthly/Yearly + Channels stepper (`2 channels/year -> $120/$240`), and `faq.html` search (`"password"` -> `1`) all passed.
  - **All 10 public pages (`1440px` & `390px`):** `0px` horizontal overflow (`scrollWidth <= innerWidth`) across every page, unified `45.6px` detail `h1` & `29.6px` chapter `h2` across all 8 redesigned detail pages, `pricing.html` `#pricing.plans` byte-identical to `HEAD`, `0` console errors, `0` failed requests.
- **Technical QA:** `python scripts/qa_approved_identity.py` passed (`13` approved assets across `15` pages and `2` manifests); `node --check website/website.js` passed; backend verification passed **`585/585`** tests (including `backend/test/website-threejs.test.js`, `backend/test/gis-qa-integrity.test.js`, `backend/test/model-qa.test.js`, and `sw.js` shell verification at `omnisocial-v41-r186`); static HTML audit confirmed strict CSP, `0` inline `style=`/`on*=`, `0` CDN URLs, `100%` valid SVG `<use>` symbol refs, `100%` valid internal links/anchors, and `--press-*` token parity (`match: true`) against app `index.html`.
- **Remaining boundaries:** Real Safari/iOS physical devices, screen-reader AT walkthroughs, and live hosted deployment checks remain separate release gates.

## Dec 17 — Independent Model QA audit & remediation verification ([full report](QA-MODEL-AUDIT-2026-12-17.md))

- **Gate verdict:** **PASS (Sound with Info Observation)** — all 5 High and 3 Medium findings remediated and locked with regression tests; 1 Info observation documented on Buffer's upstream Essentials annual crossover past 99 channels without altering locked tiers.
- **Model benchmark results (before → after):** M1 hallucination firewall recall `30.0% → 100.0%` (FNR `70.0% → 0.0%`), M1 retrieval `37.5% → 100.0%`, M1 owner-edit re-grounding `fail → pass`, M1 HTTP provider robustness `0/4 → 4/4`, M2 payment verification safety `0/4 → 4/4` (currency mismatch, closest tolerance match, replay detection, non-positive OCR), M3 safety gate F1 `94.7% → 100.0%`, FAQ F1 `54.5% → 100.0%` (FPR `100% → 0%`), trigger F1 `71.4% → 100.0%` (FPR `80% → 0%`), lead phone F1 `61.5% → 100.0%` (FPR `83.3% → 0%`), M4 analytics sort-invariance delta `25.0% → 0.0%`, M5 competitor pillar F1 `50.0% → 100.0%` (FPR `100% → 0%`).
- **Disk verification:** `npm test --prefix backend` passed **`585/585`** tests (including 3 new suites in `backend/test/model-qa.test.js`); `npm run typecheck` (`0` errors across `@wat/shared`, `@wat/api`, `@wat/web`) and `npm test` passed **`217/217`** Vitest tests in `whatsapp-tool` (including 5 new suites in `tests/ai.test.ts`); `python scripts/qa_approved_identity.py` passed (`13` frozen assets across `15` pages and `2` manifests); `node --check` passed on `app.js`, `campaigns-ai.js`, and `competitors.js`. Live external LLM/OCR provider evaluation in staging remains a separate gate.

## Dec 17 — GIS QA audit & remediation verification (`omnisocial-v41-r185`)

- **Gate verdict:** **PASS** (after fixing all 5 Major and 1 Minor findings and re-running every check; `0` Critical issues).
- **Spatial & topology verification:** Verified `0` geographic GIS files and `Permissions-Policy: geolocation=()`. Verified exact 3D bead-to-torus Euler transform (`RMSE = 0.000000` on `innerRail` and `outerRail`, down from `0.7951` / `0.9872`). Verified all 3 Draw.io diagrams (`database-er.drawio`: 66 vertices, 25 edges, `25/25` persistent SQLite tables; `technical-architecture.drawio`: 14 vertices, 8 edges; `user-flows.drawio`: 19 vertices, 16 edges) pass with `0` duplicate IDs, `0` dangling edges, `0` overlaps, `0` child overflows, and `0` edge crossings.
- **Temporal CRS, metadata, brand & backend verification:** Temporal CRS stress test passed `28/28` (including `undefined`/`null`/blank/padded zones plus `America/New_York`, `Europe/London`, `Australia/Lord_Howe`, `Pacific/Chatham`, `Pacific/Apia`, and `Antarctica/Troll` transitions). `npm test --prefix backend` passed **`582/582`** tests (including 4 new regression suites in `backend/test/gis-qa-integrity.test.js` and updated `backend/test/website-threejs.test.js`); `python scripts/qa_approved_identity.py` passed (`13` frozen assets across `15` pages and `2` manifests); `openspec validate --all --strict` passed (`161/161`); `sitemap.xml` (13 URLs), `sw.js` (85 cached assets), manifests, and all OG PNG dimensions (`1200×630`) verified `100%` against disk.

## Dec 17 — Website Three.js 3D stage & spec-driven planning verification (`omnisocial-v41-r184`)

- **Product QA (headless Chrome on local HTTP checkout server):** Verified `website/index.html` across `320`, `390`, `768`, and `1440` px in Light and Dark themes plus `prefers-reduced-motion: reduce`. Confirmed opening `<h1>` (`"Plan your social week. See what’s ready."`), `#tour-calendar img` at `y = 43` (`< 700`), zero horizontal overflow (`scrollWidth <= innerWidth`), live WebGL rendering (`1182×460`, `data-webgl-ready="true"`), all 4 interactive modes (`Week calendar`, `19 channels`, `Queue & review`, `Brand outreach`) updating the 3D scene and `aria-live="polite"` status, Pause/Play toggle (`44px` height, `aria-pressed`), automatic Light/Dark token sync, reduced-motion hiding `.hero-3d-layer` and freezing `#studio-3d` to a static frame (`Play 3D motion`), visually inspected desktop Light/Dark and 390px mobile screenshots, and recorded `0` runtime exceptions and `0` failed requests.
- **Technical QA:** `npm test --prefix backend` passed **`578/578`** tests (including `backend/test/website-threejs.test.js` enforcing strict CSP, zero CDN URLs, `vendor/three/LICENSE`, detail-page isolation, `sw.js` `omnisocial-v41-r184`, `index.html < 70,000` LF bytes, and Spec-Kit/OpenSpec/Draw.io completeness); `openspec validate website-threejs-3d-stage --strict` passed; `python scripts/qa_approved_identity.py` passed (`13` approved assets across `15` pages and `2` manifests); `node --check website/three-stage.js` passed. Real Safari/iOS WebGL and physical-device checks remain outside automated local Chrome verification.

## Dec 16 — Audit remediation verification (`omnisocial-v41-r183`)

- **Frontend security & data safety:** Verified `validateBackupPreferences()` accepts all 12 module extra keys (including `sm-wa-saved-replies`, `sm-wa-thread-meta`, `sm-signatures`, `sm-streak-goal`) while sanitizing injected HTML/URLs/numeric payloads; verified `[data-dyn]` rejects disallowed properties (`position`, `inset`, `z-index`, `content`, `url(`, `expression(`); verified `sites-funnels.js` enforces `sandbox=""`, strict preview CSP meta, escaped `</style>` exports, and numeric/escaped `v.num`/`leadsA`/`leadsB`; verified `contacts-crm.js` neutralizes leading CSV formula characters.
- **Accessibility, UI & build parity:** Verified dark-mode `#a78bfa` contrast (`5.90:1` on `--ui-tint`, `6.45:1` on `#19191b`, `6.77:1` on `#141415`), `.ghost` borders (`3.04:1` light / `3.02:1` dark), Instagram Try-It badge `#c71f5a` (`5.57:1`), red `.ghost.danger-text` destructive buttons, `<h1>` headings across all 16 sections with zero `h1 → h3` skips, `tools/ui/build.mjs` exit 0 syncing `shadcn.css`, `index.html` `< 70,000` LF bytes, `0` inline `style=`/`on*=` attributes, and `node --check` passing across all edited JS files. Manual AT (NVDA/VoiceOver) and physical Safari/iOS checks remain outside automated local verification.

## Everyday navigation

See [everyday navigation evidence](EVERYDAY-UX.md) and scripts/qa_everyday_ux.py for the offline keyboard, focus, search and contact-return checks. Run alongside qa_workspace_options.py and qa_design_system.py.

For the latest Dec 16 evidence, use [current releases](CURRENT-RELEASES.md), [active sequential QA register](QA-CYCLE-2026-12-16.md), [platform journey checks](QA-PLATFORM-JOURNEYS.md), and [anti-slop QA](QA-ANTI-SLOP-DEC-16.md). Counts below are dated baseline receipts, not current release certification.

Baseline: draft PR #3 at `5dfcc7e0e8fe42dcbeb8bd71aca04252fcf57af4`. This round exercised local app assets and disposable loopback databases. No provider post, DM, email, phone call, or ad spend. Severity drives next implementation, not the number of green tests.

| Finding | Product verdict / evidence | Next action |
|---|---|---|
| UI-01: dropdown arrow and value padding | Fixed in this draft. The new Chromium test rejected the baseline at 320px (OS arrow; 12px value padding with no shared reserve). Revised controls passed at 320/390/768/1024/1440 in light and dark, with 29 visible controls per configuration, keyboard value changes and native fallback in forced colors. | Reuse the shared rule. Safari and actual 200% browser zoom still need separate verification. |
| UI-02: pending invitation actions widen phone viewport | Fixed in this draft. On baseline 390px, all three buttons in a populated row pushed the viewport to 395px. With the fix, the original two-workspace browser journey passed at 390 and 1440 including replacement, wrong-account rejection, cancel and reuse rejection. | Keep populated layouts in the invite regression; empty page screenshots missed it. |
| MSG-01: “Shared inbox” implies permissions the app has not implemented | Corrected product copy. Readiness and draft-only handoff passed at 390 and 1440. Main app checks companion readiness; companion supports owner-only threads and replies. No team assignment or shared inbox access. | Build workspace-authorized receive → assign → reply → receipt, then explicit human pause/resume. Do not share the owner login or relax the boundary. |
| PUB-01: Carousel selection does not offer real carousel media | Blocked in product. File input and saved record carry a single asset. | Add a backward-compatible asset collection with preview/reorder, required upload and validation against channel capability. |
| PUB-02: caption-only Reel saved Ready | Reproduced in real Chromium at 390 and 1440. Both exact-channel sample posts with a shared image link and Calendar/Queue reload work; the missing-media case also saved Ready when it should not. | Enforce readiness consistently in Compose, Queue and approvals, API and scheduler. Leave incomplete drafts editable. |
| ACC-01: unsupported free-text entry and first-run sample accounts | Platform selection fixed: Accounts starts with a required choice from 19 types; Compose keeps its current platform. Rechecked local save, reload, cancel, duplicate, and same-handle Instagram/TikTok identity. Clean first run still shows sample accounts and a default starter handle. | Separate examples from own accounts in a dedicated onboarding change. Connection still requires a separate provider step. |
| ANA-01: manual analytics vs live refresh gap | Local manual metrics and matching CSV verified at 390 and 1440. A signed-out click only gives a setup toast; source shows that server result does not refresh the current chart or table in place. | Account/date/provider-scoped refresh with timestamp and an actionable setup entry; keep unknown different from zero. |
| TEAM-01: first-time invited user on closed-registration server | Partial. Existing account invite and role worked locally; a new recipient on a closed server has no self-service path and some API errors surface in Roman Urdu. | Give a clear recovery/contact-owner path. Translate surfaced errors without weakening role enforcement. |
| DELIVERY-01: provider and retry status | Not certified. Backend scheduler's legacy unnamed destination fallback needs an exact-account test. Repeat, bulk and filter fixtures still need authorized team records. | Verify exact accounts, revoked/expired connections, unknown results and targeted retries in authenticated staging. |
| EXP-01: AI DMs/voice, ads, sites, funnels, competitor suggestions | Required; not implemented. Strict planning spec is documentation, not a running feature. | Build in stages and reject any new navigation that ends at a nonfunctional control. |

## Technical evidence

- Core backend: 451/451 local tests after excluding localhost, IPv4 and IPv6 loopback from the environment proxy; initial run was 450/451 (IPv6 fetch hit proxy). No backend, API or schema edits for this batch.
- Original shared design regression: 22 routes at five widths and in both themes. WhatsApp readiness/boundary checks use synthetic responses and never send.
- Separate baseline checks: 16 selected Team backend tests; 198 companion tests and 55 stub smoke checks. These are not live provider results. Seven existing publishing/analytics scripts passed; three old fixture assumptions remain open. No need to sum overlapping tests.
- Independent release review remains open; earlier 48-pass work is tracked separately. Browser checks this round were Chromium, not Safari or a physical device.

## Human-touch review, after core flow acceptance

- Ask a new creator to complete a real journey without coaching. Can they predict the outcome from the labels, explain what happened, and recover from an error? Reject copy that sounds friendly but hides the failure or next step.
- Review empty and populated screens, long content, both themes, narrow screens and keyboard navigation. Reject decorative variation that shifts controls, obscures status, or changes a familiar action.
- If creative audio treatment is implemented, compare untreated and treated output at comparable loudness on phone speakers and headphones. Check intelligibility, caption accuracy and a usable Clean option. Verify that Calls and Inbox never get simulated background audio and that AI disclosure and human handoff remain clear.
- Record verdicts and evidence per surface. This checklist is an acceptance requirement, not a record of executed QA.

## Bento layout review (planned)

Use the [Overview acceptance cases](UI.md#bento-layout-overview-first). Track this as not run until the actual layout is exercised. Reject if any previously reachable workflow, keyboard sequence, or mobile layout regresses.

## Dec 14: pre-release technical tools

Owner reference: [@baqar.dev's reel](https://www.instagram.com/reel/Dg5Kf_tBDqY/). Runs below used draft commit `7730111a59371107ffdeed098146cc77e3bf80c5`. No production traffic, provider messages, or credential validation.

| Tool | What ran | Result and limit |
|---|---|---|
| [Autocannon](https://github.com/mcollina/autocannon) 8.0.0 | Loopback GET /health, disposable SQLite instance, scheduler off. Warm-up at 10 HTTP connections, then 100 connections. | At 100 connections: 103,472 HTTP 2xx responses in 11.03 s, zero HTTP failures/timeouts and p99 21 ms. This is a health-endpoint benchmark, not 100 people posting, uploading, or using Inbox. Measure representative authorized staging journeys before making a capacity claim. |
| [Lighthouse](https://developer.chrome.com/docs/lighthouse/overview) 12.8.2 | Mobile simulation on the local Overview, with a separate repeat without the load run. | Initial performance 71/100; isolated repeat 80/100, LCP 5.0 s. Automated accessibility 100 in both, not a full accessibility pass. The largest element in the initial audit was the Overview subtitle. Investigate first render, stylesheet blocking and content hydration; recheck production separately. |
| [Gitleaks](https://github.com/gitleaks/gitleaks) 8.26.0 | Redacted Git history and tracked-tree scans. | Scan completed; manual classification remains required. An automated match does not prove a live credential. Keep raw values and detailed findings out of the public repo. Rotate confirmed exposed credentials and prevent recurrence before calling the security check clear. |

These supplement, not replace, first-time user journeys, permissions, real-provider verification, and the independent rejection review.

### Dec 14 follow-up: Gitleaks match triage

A second redacted history scan on `d2d513a0f5811af1916b5c9bb5e2fb91dbbcb41d` reproduced 28 matches. Reviewed each matched line and its use in the source at the matching commit: 26 synthetic test or loopback QA values, one browser session-storage key, and one generated index metadata match. No production credential was identified among these matches. No real calls or token validation were attempted, no secret values were published, and no broad rule suppression was added. This does not cover deployment environment variables, private provider settings, issue text, external logs or accounts.


### Overview Bento: local browser evidence
- `CHROMIUM_PATH=/tmp/chromium python scripts/qa_workspace_views.py` exercises 320, 390, 768, 1024 and 1440px in both themes with synthetic empty and populated workspaces. It checks overflow, content-width track selection, keyboard order from New post to View queue, original record editing, the three Planner filters, follow-ups and Analytics.
- The baseline places the already-existing controls in separate global-width grids and repeats the follow-up destination in the priority shortcuts. The new Overview measures its available width, leaves a full-width rollup, and offers one dedicated due follow-up shortcut. No provider was called.
- Actual desktop 200% browser zoom and hosted role-specific verification were not run for this slice; viewport-width coverage is not equivalent to either.

### Integrated requirements-first pass

- Backend: 455 passed, 0 failed. Six OpenSpec changes passed strict validation: Reel, Carousel (design only), Overview, invite recovery, guarded analytics and growth workspace (planning only).
- Local browser: Overview and workspace design regressions passed at 320/390/768/1024/1440 in both themes. Reel, Team invite, and Analytics CSV journeys were exercised at 390 and 1440. Accounts lifecycle passed including visible sample labelling, add/reload, and unchanged exact-account behavior. No real provider or off-device hosted connection was exercised.
- Mobile Lighthouse on the integrated local Overview: performance 81 and automated accessibility 100, LCP 4.9 s. This is a lab result, not a confirmed speed improvement or complete accessibility sign-off.
- Guarded Analytics browser replay used synthetic provider responses at 390 and 1440px. Legacy no-POST, scoped chart/CSV refresh, manual record preservation and expired-session recovery passed. One authenticated seeded mobile Analytics state widened to 469px at a 390px device width. The overflow is open; it is not evidence that the mobile Analytics layout is cleared.

### In-app WhatsApp read path

Run `CHROMIUM_PATH=/path/to/chromium python scripts/qa_whatsapp_in_app_inbox.py` after installing the backend and companion dependencies and building `@wat/shared`. This starts both actual applications on loopback and injects a synthetic event through the companion's inbound handler. It does not intercept Inbox API responses or contact a WhatsApp provider.

Product exit criteria beyond this test: configure the actual workspace and WhatsApp installation in staging, receive a real test message, allow team assignment and scoped replies without silently resuming the bot, and verify provider receipts in the same thread. The draft does not meet those criteria yet.

## Dec 15: Two-Layer QA pass (local workspace, backend, companion, and website)

Local verification against `http://localhost:4173/`, the Node backend test suite, `whatsapp-tool`, and the marketing website (`website/*`). No live social provider publish, WhatsApp delivery, ad spend, or production staging connection was exercised in this pass.

### Product QA verdict

- **Live Chromium Owner-Style Product QA (`http://localhost:4173/`):** 10/10 real owner journeys passed with 0 `pageerror`, 0 CSP violations, and 0 console errors.
- **Mobile layout follow-up caught and fixed:** the `390x844` mobile check flagged a 20px horizontal overflow on `#campaigns`; fixed in the paired `modules.css` and `campaigns-ai.js` pass (re-verify at `390px` and `320px` once that edit lands).
- **Marketing website (`website/*`) live CDP pass:** passed across 11 viewports (`320`, `390`, `560`, `768`, `861`, `900`, `960`, `1024`, `1048`, `1280`, and `1440px`) in dark and light themes with 0 JS errors, 0 horizontal overflow across all 6 pages, anchored `.mobile-menu`, 2-column mobile `.calmini`, single-row `861–1280px` desktop nav, `scroll-margin-top: 76px`, working `#favicon` light/dark toggle, high-contrast light-mode X avatar, and working `#try-form` handoff to Compose.

### Technical QA verdict

- **JS syntax checks:** 11/11 workspace and website JS files passed `node --check`.
- **Backend contract tests:** 67/67 passed (strict CSP, DOM contracts, platform modules, WhatsApp write routes, and direct publishers).
- **`whatsapp-tool` companion suite:** 205/205 Vitest tests passed (15/15 test files, `v26.0` default Graph version, `/reply` and `/takeover` write bridge).
- **Remaining boundaries (not cleared by local QA):** hosted OAuth/Meta staging credentials and live delivery receipts, physical Safari/iOS and 200% browser zoom checks, and running `git rm -r --cached graphify-out` before pushing so tracked generated artifacts stay out of the remote repository.

## 2026-12-15 — first-run navigation baseline

At GitHub main 15c48f0, node scripts/qa_action_inventory.cjs (Playwright with Chrome) opened 15 sections at 1440 and 390 px and asserted the active destination after each reload. 30/30 passed without page exceptions. Local request interception served repository files and an empty service worker. Offline behavior, actual provider delivery and hosted authentication were outside this check. See [control inventory](ACTIONS.md).

Connections is a child of Accounts. Overview New post and Compose both open Compose. Queue and Calendar also expose New post. Keep creation in Compose and evaluate shortcuts separately from repeated mutations. A fresh visitor can reach Compose, Queue and Analytics before connection. This fails the requested connect-first journey. The Library shows several Add controls that need contextual review. This inventory excludes modal-only actions, populated records, role-specific actions and global Settings.

## Dec 15 — entry regression check

Chrome at 390 and 1440 px passed seven gated direct routes per width plus sign-in settings, explicit local planning, and 15 section visits and reloads per width. Both themes checked for horizontal overflow on entry and Overview. ACTIONS.md now describes local planner mode. Node API tests encountered EACCES connecting to the local test server, including analytics. These tests do not establish provider or hosted behavior.
Preferences follow-up: both widths passed 19 choices, preferred Instagram order after reload, brand and topic caption hint, untouched caption value and no page overflow. Tested local mode. The sign-in redirect still needs a live server check.

## 2026-12-15 — navigation and regression evidence

Chrome at 390 and 1440 px passed 30 section reloads, 14 gated deep links, Settings isolation, saved media placement, Calendar to Settings to Back and reload, and role/topic/channel preferences. OpenSpec strict validation passed 12 of 12. Mobile sign-in inputs now stack. Calendar interior was left unchanged.

The ordinary network suite failed with loopback EACCES. From backend, run node --require ../scripts/inprocess-qa.cjs --test --test-concurrency=3 --test-timeout=20000 test/*.test.js for isolated coverage. All 493 passed after fixing Windows subprocess cleanup, newline handling, topic truncation and the HTML size regression. This test-only preload delivers local fetch requests to in-process handlers. Socket behavior, service worker operation and real provider calls remain unverified.
Dec 15. Chrome at 1440 and 390 px passed scripts/qa_post_journey.cjs using a dated LinkedIn Profile draft, matching preview and one revised record after Calendar edit. Both widths passed scripts/qa_workspace_auth.cjs with the in-process preload and a temporary in-memory database for registration, direct Connections entry, locked Compose on reload and sign-out. The 493 isolated tests passed again. Provider OAuth and hosted sessions remain separate.
Dec 15. With temporary SQLite and a provider fixture, Chrome at 1440 and 390 px passed registration, locked Compose, picker, simulated confirmation, one server-only account in Accounts, Overview, Composer reload and selected handle, disconnect, lock restoration and logout. No live provider or publication. 493 isolated checks passed before the final server-only account row addition. The auth journey was rerun after it.
Dec 15. Reproduced a personal post stuck at Review when its server account had no local duplicate. In Chrome at both widths the same fixture now reaches Ready individually and via bulk action after reload. Wrong-handle and wrong-workspace guard checks returned false. Verified last disconnect relocks Compose before logout and a personal record survives sign-out.
Dec 15. scripts/qa_team_invitation.cjs reproduced registration ending at Settings. After the fix, independent owner and guest sessions at 390 and 1440 px passed invitation copy, registration, explicit join, role changes Editor to Viewer to Admin, permission visibility and reload. The phone case also reloaded Settings mid-journey. Test clipboard and isolated SQLite only. No email sent. The isolated backend suite passed 493 of 493, and the route inventory passed again.
Dec 15. The team test first reproduced a review with a blank account and a YouTube placeholder resolving to a sample handle. The fixed Chrome flow at 390 and 1440 px verifies caption retention, explicit choice of the simulated Instagram connection, editor submission, change note, resubmission, owner approval, one shared Ready record, viewer restrictions and a separate incomplete YouTube draft blocked from review after reload. No post was published.
Dec 15. Chrome 390 and 1440 px with temporary SQLite passed owner, editor and anonymous client interaction. The client commented and approved without sign-in. Queue stayed In review. The owner could see approval and revoke the link. The guest no longer saw the caption or active controls on reload. A second link expired in the fixture while open. Comment submission cleared its content and reload stayed unavailable. The review dialog had no horizontal overflow at either width.

## Dec 15 — continued Work plan on PR #5
- Chromium: six independent scripts ran successfully (Analytics capture, CSV, and overflow/focus; Contacts filter; local WhatsApp drafts; anonymous client review retry). Capture/CSV and the three feature journeys passed at 390px and 1440px; the keyboard and narrow shell regression passed at 320/360/368/390/1440px. Before: the 320px document widened to 332px and selecting an account dropped keyboard focus. After: the document fits; account selectors retain focus and the table scrolls inside its container.
- Negative paths: Contacts no matches exposes no old record actions; WhatsApp drafts reload in their own thread without generating a message; a temporary review 503 is retryable and a saved decision is not presented as failed when the follow-up fetch fails. Expired/revoked links still reveal no post.
- Technical: 493/493 isolated backend tests and 18/18 strict OpenSpec items passed. These do not verify real providers, production email, or live submissions. No owner/client data or outbound messages were used. The older owner-side Python share fixture does not yet negotiate the connect-first gate; its previous failure to open Queue is not a recipient-flow failure and is not counted as passed.
- Adjacent regressions: Chromium at 390px and 1440px re-ran the module route inventory and draft → preview → Queue → Calendar edit/reload. The full Team invitation/role/shared-review and anonymous approval/revocation/expiry journey then passed against temporary SQLite at both widths. That suite initially caught a close-event race that left the one-time client URL in its hidden field; Done, backdrop and Escape now clear it synchronously. The older standalone Python fixture is not needed to claim this evidence; the backend-backed CJS journey is the supporting evidence.

## Dec 15 — next local modules
- Two-width Chromium pass (390/1440px): Library keeps an existing attachment on cancel and restores the approved new attachment after reload; caption survives. Manual Inbox keeps closed entries visible when a reply is recorded and requires explicit Reopen. AI drafting removes the seeded legacy key container without reading it, rejects a non-loopback model URL, runs STOP before any model request and returns a synthetic loopback draft only. Sites version history reaches v22 at a 20-entry cap, restores the selected page after reload, and reports synthetic quota rejection on save/restore.
- Adjacent route inventory and Compose → Queue → Calendar edit/reload passed at 390/1440px. Calendar layout unchanged. 493 isolated backend tests passed. No live Meta or cloud model calls, real lead, publish, paid action, or outbound message. The loopback model result is a browser fixture, not a running Ollama certification.

## Dec 15 — restore, competitor evidence, WhatsApp and Platforms
- Settings: Chromium 390/1440 verified two tabs, refusal when Contacts changed during confirmation, explicit affected category, successful partial restore, unrelated links preserved, and reload.
- Competitors: four Chromium cases per width verify suggested examples versus observed records, saved-account identity, Compose handoff/cancel and preservation of a saved-post edit. All fixtures were local/synthetic.
- WhatsApp: local two-server journey with synthetic messages. Mobile editor and desktop owner can open without a publishing account and verify both takeover directions after refresh; desktop viewer denied; signed-out path requests no Inbox data. No Meta calls or outbound message.
- Platforms: four Chromium widths (320/390/861/1440) each verify home entry, exact 19 entries, synthetic-data product screenshot, both themes, local links and sitemap. Image captured from Social accounts in the running app. Adjacent Compose → Queue → Calendar edit/reload repeated at 390/1440; Calendar design unchanged.
- Technical rerun: 493/493 isolated backend and 21/21 strict OpenSpec checks passed. Two legacy tests initially needed their expectations brought in line with scoped backup writes and exact companion acknowledgements; those test gates were retained and the full backend suite reran green.

## Dec 15 — Compare and analytics provenance
- Compare and Platforms passed at 320/390/861/1440px in both themes; 11 public routes and sitemap entries plus website-to-Compose handoff passed at 390/1440px. Competitor names link to official workflow documentation; no guessed pricing.
- At 390/1440px, two synthetic same-platform accounts keep their separate values, scope and source across Overview chart/table, Analytics, CSV and reload. No real provider or live figures were asserted.
- In Chromium at 390/1440px, two real synthetic PNGs remained ordered on both Instagram and LinkedIn Queue copies after reload and independent edit. The exact LinkedIn variant survived, and removing a slide on one copy did not alter the other. Personal sync is explicitly paused with a local multi-slide post to preserve the device-only record. No connected account or external post was used.

## Dec 15 — exact publishing identity, WhatsApp receipts and launch guides
- 495/495 isolated backend and 22/22 strict OpenSpec checks passed. Provider fixtures used explicit channel identities and verified no create/publish submission for missing or mismatched identities; formerly permissive synthetic positive fixtures were updated to name their exact accounts. No provider credentials or traffic.
- Local Chromium 390/1440: the MCP setup requires a valid explicit account ID and the 14 displayed tools/read-only annotations match the local stdio server. The two-service WhatsApp inbox exercise verified editor/owner/viewer boundaries and the stub reply's not-sent label after reload. Companion receipt tests also verify dry-run shape. This is not Meta delivery.
- 13 public route and sitemap checks at 390/1440, plus the two new guides, images and both themes at 320/390/861/1440. The browser screenshot uses an empty local account field; no credentials are shown. No Calendar change.

## First-run and Inbox release checks

Use `scripts/qa_first_run_account_isolation.py` and `scripts/qa_manual_inbox.py` for clean-browser Accounts and Inbox, and `backend/test/carousel-delivery-gate.test.js` for incomplete media. Local browser and server tests do not verify live provider connections or delivery.

Dec 15: Settings backup and restore now disclose that IndexedDB/OPFS originals are excluded; saved previews and links may transfer. Clean-browser restore and cancellation verified at 390/1440. Portable original bytes and hosted multi-device assets remain open.

### Manual Carousel handoff
The Compose → Queue browser journey checks exact ordered original downloads and unchanged post status, including an edit that leaves one slide and returns to the single-file control. The journey does not establish hosted storage or provider delivery.

### Team Carousel originals

Run scripts/qa_hosted_carousel_originals.py against real disposable loopback SQLite/auth. Verify owner mobile selection/reorder/save/reload, stale writer refusal, Viewer desktop exact downloaded bytes and no post status change. No live provider or hosted deployment is implied.

### Team Carousel originals: file validation and test discovery

- Product check: a PNG or JPEG that is unreadable or exceeds the image dimensions is rejected before save. The editor can remove and replace it without changing the saved carousel. This is a decoding check, not malware scanning.
- Browser acceptance: an interrupted PNG is rejected at 390px; replacing it lets the owner reorder, save, and reload. A separate Viewer at 1440px downloads byte-identical originals in order. A stale writer at 768px cannot overwrite the current revision. The post stays Draft.
- Backend test discovery includes the direct-publisher and MCP setup tests previously skipped by the static list. Only `*.test.js` files are counted, not fixture helpers. Real loopback and the optional in-process suite remain distinct from hosted or provider verification.
- Not ready for a hosted release until the deployment runtime is verified with the pinned decoder and persistent SQLite storage. Larger images, video and external publishing remain outside this chunk.
- Team Carousel in-place preview: mobile keyboard can open a selected PNG; switching preview shows only one image, and reordering updates its slide number. Viewer preview after reload uses the authorized original endpoint; closing it removes the image. External HTTPS references still open only on an explicit link click.

### Local release-process check: Team Carousel

- `npm run smoke:carousel-release` starts the normal entry point in production
  mode with synthetic users and no provider configuration. On Linux x64
  (Node 22.13.0 and 24.24.0, Sharp 0.35.6/libvips 8.18.8), saved order and exact bytes
  survived both process restart and snapshot restore. Viewer downloads
  stayed read-only, unauthenticated and unrelated sessions were denied,
  allowed-origin CORS worked, and the post remained Draft.
- Replaced the Render Free launch path for shared data. Its temporary disk
  does not preserve the database or originals. Live HTTPS, mounted storage,
  and backup/restore at the actual host are still release gates.

### Team Carousel first-draft journey

- Before: Compose advertised the local multi-file picker for Team Carousel, then rejected those files on save. An ordinary draft toast did not identify its Queue uploader. The review card offered Approve even when this format could not go Ready.
- After: Compose names the Team limit before attachment and uses **Save draft and add slides** to open that exact draft’s **Team carousel media** dialog under Queue. Queue is still the only shared uploader. Review supports inspection and Request changes, without a Ready confirmation.
- Verify on the real loopback app and SQLite at 390px and 1440px with synthetic Editor and Owner sessions, including a previous Queue filter that would hide the newly created draft. Exercise attachment, persistence, feedback, and ordinary Team posts. Personal Carousel retains its original file workflow. This is not hosted or provider QA.
- The older mocked team decision browser script lacks a connected-account fixture and stops at onboarding on the unchanged parent too. Do not count it as a passing run.

### Client review disclosure for Team Carousels

- The owner is told before creating a link that private Team slides are not shared. The created-link dialog and signed-out review show the same limit. The link can still show the caption, first comment and a separate media link.
- Verify with a signed-out loopback browser: see the caption and the limitation, confirm the response contains no private slide names or files, record caption approval, and confirm the Queue status stays In review. Team access and original downloads are unchanged.

### Authenticated Analytics comparison on mobile

- Re-ran the old page-overflow report with 28 synthetic manual snapshots synced through the real loopback backend. On this head, the page already fit 320px and 390px in both themes; do not claim the old page spill was reproduced.
- Found a narrower usability gap: the comparison was not explicitly in the keyboard Tab order and long account names made the table 1,182px wide in this fixture. The named comparison region can now receive Tab focus and scroll with arrow keys; names wrap without clipping. The same table measured 752px on both tested mobile widths, without widening the page.
- Verified at 320px, 390px and 1440px in dark and light themes: account selection, editable record, filtered CSV and manual source labels. Existing long-name and Analytics scope journeys are checked separately. No provider metrics were fetched.

### Server settings: one download and local ownership recovery

- Fresh and switched sessions previously rendered two identical Download server data actions. The ownership warning now points to the single normal control and makes Export local backup available before download.
- With a known different local owner, a routine upload no longer offers to send the previous account's records. Local ownership can still be assigned consciously, without sending anything, in its own confirmation. Cancel stays the safe default.
- Tested in Chromium at 390px and 1440px with a real loopback backend, separate synthetic owners and an intentionally interrupted download. Local backup, cancellation, retry, ownership confirmation and the confirmed replacement were exercised; no sync write to the server occurred in this journey.

### Personal sync: saved account list

- Saved social accounts used to be omitted from the ownership warning and a successful download only updated notes on handles already in the browser. The restored list now commits with the other browser categories, with old custom profile metadata preserved only for the same known owner. Incompatible or incomplete cross-account snapshots are rejected before replacement.
- Verified an account-only mismatch at 390px and a saved account plus draft at 1440px. No sync upload occurred, backup contained the old handle, and the replacement handle and its note survived reload. Account restoration is not provider authorization.

### Team invite recovery: new users and two tabs

- Open registration: a new synthetic account creates its login and joins from
  the invitation on real loopback SQLite. A second tab still gets a rejected
  acceptance for the consumed token; the app verifies existing membership
  separately and opens the appropriate workspace without redeeming again.
- Closed registration: a new synthetic user gets an explicit owner-assisted
  recovery notice that survives reload in their tab. The password does not
  remain in the form, the invitation remains available, and nothing retries
  automatically. A pre-existing account can sign in and accept as usual.
- Verified these four combinations at 390px and 1440px, without changing the
  server registration policy, triggering mail, or testing a provider.
### Dec 16 parallel batch acceptance

Product checks use synthetic browser records for the actual Settings, Competitors, and Sites & Funnels entry points. Check weekday-specific time selection and backup restore, manual citation persistence and export, and form destination review plus jump-to-edit. Keep 320/390/1440 viewport evidence wherever the individual runner covers it.

Technical checks are separate: strict OpenSpec changes, app syntax, backend suite, neighbouring flow regressions, and release artifact checks. Public Pages is the browser app; deployed provider and Team acceptance stay open.

### Dec 16: protected identity before rollout

Run `python3 scripts/qa_approved_identity.py` before merging redesigns. It compares 13 approved assets byte-for-byte and checks use of the identity on 15 app, marketing and support pages and both install manifests. This is a brand-preservation check, not a visual or product-wide QA pass.

Baseline review also re-ran the hidden/visible entry points on current mobile navigation. The guard expects Calendar as a direct mobile destination, WhatsApp in More, and Settings on its own deep link. The independent Inbox route check reproduced an existing issue: the #inbox hash selects Outreach and is absent from command search. That is a tracked navigation failure, not a cosmetic change in this batch.

The refreshed first-run operator fixture creates its own account before Compose, then matches the same saved Draft through Queue, Month and Week and verifies a local assignee after reload (390/1440px). The navigation fixture now exercises direct Calendar, More/WhatsApp, Settings focus, search and Back/Forward (320/390/768/1440px). These regressions do not certify hosted sign-up, invitations or delivery.

## Manual inbox navigation

Dec 16, local Chromium, synthetic data, base `18edf84`. A new visitor following `#inbox` saw Outreach on the original setup screen. The route now identifies Inbox and opens one manual log after local setup. No real messages were fetched or sent.

| Check | Evidence and limits |
|---|---|
| `scripts/qa_inbox_navigation.py` | 10/10 cases: 320, 390, 720 at 2× device scale, 768 and 1440 CSS px in light and dark. Mobile More or desktop keyboard entry, Ctrl+K, no manual message body in global results, distinct counts before/after Mark read, active states, title focus, Back/Forward, reload, no page overflow. 720 is a reflow proxy, not native 200% zoom. |
| `scripts/qa_manual_inbox.py` | 390 and 1440: setup, required account and sender, DM/comment, per-account filters, reply draft, copy, explicit sent record, close/reopen, delete/undo, reload and both WhatsApp handoffs. Manually recording a reply is not sending it. |
| Adjacent navigation | `qa_mobile_navigation.py` passed at 320/390/768/1440. `qa_queue_history.py` and `qa_revamp_journey.py` passed at 390/1440, including the scoped Queue return and Calendar. Baseline Queue test used the former More → Calendar path; use the Calendar tab and current Settings title focus instead. |
| Outreach | `qa_outreach_exact_sender.py` passed at 390/1440 after choosing manual mode, which the baseline test skipped. The older opt-out script also stops at the setup gate on the base. A separate synthetic keyboard run exercised opt-out and CSV restoration, but pointer confirmation in the note dialog hit an interception. Pointer retest is open; the original opt-out test was not weakened. |

Not verified in these runs: hosted sessions, real provider inbox or sending, native browser zoom, other engines. See the [OpenSpec change](../../openspec/changes/separate-manual-inbox/proposal.md) for the scope.

### WhatsApp phone search

Run node scripts/qa_wa_phone.cjs from the repository root. Chrome 390 and 1440 passed with the actual inbox module mounted in an isolated local fixture. Checked formatted and compact queries, mixed text, punctuation, Unread and clearing. No hosted provider or full shell test.

### Local number lookup after #109

With CHROMIUM_PATH=/usr/bin/chromium, scripts/qa_whatsapp_local_drafts.py passed at 320, 390 and 1440 px. The full shell covered rejected storage, retained filters, retry, selection, reload, numeric search and keyboard opening. The isolated scripts/qa_wa_phone.cjs passed at 390 and 1440 px. No provider or hosted test ran.

On the #109 baseline, scripts/qa_design_system.py passed across 22 routes, both themes and five widths from 320 to 1440 px. scripts/qa_approved_identity.py verified 13 assets, 15 pages and two manifests.

### Main workspace checks after #109

See the [release verification](MAIN-VERIFICATION.md) for limits and the remaining work by capability. The search check opens the actual command list, selects every destination with the keyboard and opens a titled draft. Run it from the repository root with CHROMIUM_PATH set to the local Chromium executable.

- scripts/qa_workspace_options.py passed at 390 and 1440 px, including the distinct manual and WhatsApp Inbox paths.
- scripts/qa_analytics_account_subset.py and scripts/qa_analytics_custom_dates.py passed at 320, 390 and 1440 px with disposable data. Same-task account picker reopening, date cancellation and scoped file contents were checked.
- scripts/qa_contacts_csv_commit.py passed at 320, 390 and 1440 px, including denied storage and concurrent data. scripts/qa_site_project_zip.py passed at 390 and 1440 px with extracted page and funnel navigation.
- scripts/qa_workspace_roles.py checked owner, admin, editor and viewer at 390 and 1440 px. The in-app WhatsApp and shared note scripts used local HTTP fixtures. No real provider messages were sent.

### Dec 16 — White shadcn/ui release

Local Chromium at the project base path verified the public editor, mobile startup, draft recovery, manual copy, reload, touch and keyboard, mock workspace gates and offline cache r180. The pricing decision script checks both billing periods at 10/11, 25/26 and 50/51 channels, the open planner link, account creation in local mode, the queue and copy. The design system script tests a legacy dark preference, T and cross-page persistence. The public tour uses fictional records. The approved identity check verifies 13 protected assets, 15 pages and both manifests. Backend tests passed 566/566. Hosted provider delivery, payments and conversion were outside these local checks.

### Buyer audit verification
Run scripts/qa_buyer_readiness.py with CHROMIUM_PATH set. It starts a disposable hosted app with an in-memory database and simulated provider outage. It checks the sample keyboard journey, cost calculation, same-origin signup, Team quote and error recovery at 320, 390 and 1440 px. Backend tests exercise role isolation, price validation, session reuse, provider status, cancellation and live-key rejection. The delivery and exact-retry fixtures include a scoped synthetic connection. No real social delivery, Stripe transaction or customer claim is verified.

### Everyday navigation release checks

Local Chromium passed the 34 task controls at 390 and 1440px, cross-screen search, retained caption, directory and pipeline return, FAQ search and clearing. Both themes passed the five-width design and workspace checks. Existing workspace options, keyboard, contact write recovery, draft-to-Calendar handoff and approved identity checks passed. The backend suite passed 569 tests and strict OpenSpec validation passed 160 items. Public rollout and GitHub checks are tracked separately on the release PR.

## Dec 19 — Owner feedback review

[Review by original feedback line, local checks and remaining release work](FEEDBACK-RECHECK.md).

See [CHANGES.md](../../CHANGES.md) for public bio publishing, social listening, mobile setup, caption checks, report branding and session replies. [Local results and outstanding acceptance](FEEDBACK-RECHECK.md#matrix-follow-up-after-the-new-tools).
