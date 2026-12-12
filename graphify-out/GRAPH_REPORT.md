# Graph Report - repo  (2026-12-13)

## Corpus Check
- 216 files · ~344,728 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 23 file(s) not represented in the graph (top: (none) 8, .css 8, .example 4)

## Summary
- 3094 nodes · 8026 edges · 118 communities (108 shown, 10 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 433 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `318c03ad`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- app.js
- LocalOrder
- StubWhatsAppAdapter
- ref_node_path
- whatsapp-catalog.ts
- assistant.ts
- .query
- src/app.js
- order-actions.test.ts
- runtime-settings.ts
- scheduler.js
- cycle10.test.js
- cycle5.test.js
- OmniSocial — Changelog
- AppConfig
- connectors.ts
- cycle33.test.js
- shared/src/index.ts
- mcp-server.js
- charCount
- renderPosts
- OmniSocial — 150 Issues / Improvements
- connect-team.js
- toast
- AssistantService
- db.js
- ref_node_assert
- app.ts
- environment
- Settings.tsx
- plural
- createMemoryRepositories
- prisma-compute/package.json
- web/package.json
- App.tsx
- clone
- icons.tsx
- connectPlatform
- Flows A-to-Z
- store.routes.ts
- renderPreview
- esc
- Orders.tsx
- OmniSocial — Flow Logic (pehle logic, phir design)
- client.ts
- Inbox.tsx
- OmniSocial Design Checklist — 100 cheezain
- logger.ts
- scripts
- KnowledgeEntry
- backend/package.json
- PaymentVerificationRecord
- WhatsAppMessage
- StoreConnect.tsx
- Har competitor, tafseel se
- OmniSocial Design System
- dependencies
- cycle28.test.js
- UserRepository
- compilerOptions
- compilerOptions
- cycle32.test.js
- README.md
- MCP Connect — connect all your social accounts to AI with BulkPublish
- OmniSocial — Product Overview
- devDependencies
- OmniSocial — Skills aur MCP Applied
- compilerOptions
- shared/package.json
- WhatsApp Automation Tool (v1.0)
- user100.js
- cycle23.test.js
- cycle37.test.js
- Conversation
- cycle29.test.js
- OmniSocial — Final Report (2026-12-12)
- AuditLogEntry
- InMemoryQueue
- compilerOptions
- cycle16.test.js
- cycle18.test.js
- cycle19.test.js
- OmniSocial — Onboarding (for new users)
- website.js
- scripts
- status-cors.ts
- cycle14.test.js
- cycle15.test.js
- Connect once, disconnect whenever you like, team alongside
- api/package.json
- OmniSocial — 100 Users Real-World Test
- OmniSocial — Saari Checklists, Platforms aur Tools se Check
- renderEmployees
- OmniSocial — Launch, Asad's steps only
- OmniSocial — All Your Social Accounts, One Place
- OmniSocial — AI Agent Teams Plan
- OmniSocial SEO Check — Asad ki checklist se
- OmniSocial — Complete Platform Report
- MCP Setup — all socials through one MCP
- Architecture
- Putting the tool online (permanent hosting)
- Operations runbook
- Design Reference — Pinterest se inspiration
- mcp.json
- ko bhi hashtag gin-ti thi, pehlay comment walay hashtag
- OmniSocial — QA Report (2026-12-12)
- OmniSocial Security
- Logger
- Basic missing cheezain — product owner audit (2026-12-12)
- pg-mem
- @types/express
- backup.sh
- restore.sh

## God Nodes (most connected - your core abstractions)
1. `toast()` - 95 edges
2. `createApp()` - 80 edges
3. `buildApp()` - 70 edges
4. `OmniSocial — Changelog` - 57 edges
5. `openDb()` - 53 edges
6. `OmniSocial — 150 Issues / Improvements` - 52 edges
7. `AppConfig` - 45 edges
8. `esc()` - 42 edges
9. `StubWhatsAppAdapter` - 42 edges
10. `LocalOrder` - 42 edges

## Surprising Connections (you probably didn't know these)
- `API endpoints (70 endpoints in total, 71 paths including the health alias)` --references--> `handle()`  [INFERRED]
  BACKEND.md → backend/mcp-server.js
- `callTool()` --calls--> `karachiNowString()`  [EXTRACTED]
  backend/mcp-server.js → backend/src/scheduler.js
- `callTool()` --calls--> `karachiToday()`  [EXTRACTED]
  backend/mcp-server.js → backend/src/scheduler.js
- `callTool()` --calls--> `postDueKarachi()`  [EXTRACTED]
  backend/mcp-server.js → backend/src/scheduler.js
- `callTool()` --calls--> `zonedToday()`  [EXTRACTED]
  backend/mcp-server.js → backend/src/scheduler.js

## Import Cycles
- None detected.

## Communities (118 total, 10 thin omitted)

### Community 0 - "app.js"
Cohesion: 0.02
Nodes (102): ACTIONS, askDialog(), askDone(), askQueue, assignees, AUDIT_LABEL, auditLog, backend (+94 more)

### Community 1 - "LocalOrder"
Cohesion: 0.05
Nodes (38): ASSISTANT_SYSTEM_PROMPT, buildChatMessages(), buildContextText(), CartContextTotals, numbersIn(), ORDER_STATUS_MEANING, retrieveContext(), RetrieveInput (+30 more)

### Community 2 - "StubWhatsAppAdapter"
Cohesion: 0.05
Nodes (27): CloudApiAdapter, FetchFn, GraphErrorBody, StubWhatsAppAdapter, SwitchableWhatsAppAdapter, asArray(), Dict, isDict() (+19 more)

### Community 3 - "ref_node_path"
Cohesion: 0.03
Nodes (65): assert, fs, os, path, root, { spawn }, { test, before, after }, assert (+57 more)

### Community 4 - "whatsapp-catalog.ts"
Cohesion: 0.06
Nodes (36): HttpError, recordAudit(), AiInput, bad(), num(), RuntimeSettingsService, tail(), WhatsAppInput (+28 more)

### Community 5 - "assistant.ts"
Cohesion: 0.06
Nodes (34): EventBroadcaster, PHOTO_MATCH_THRESHOLD, EventBroadcaster, PaymentError, PaymentsDeps, PaymentsService, bufferText(), ChatMessage (+26 more)

### Community 6 - ".query"
Cohesion: 0.06
Nodes (24): runMigrations(), SqlExecutor, createPostgresRepositories(), mapCart(), mapContact(), mapConversation(), mapDraft(), mapOrder() (+16 more)

### Community 7 - "src/app.js"
Cohesion: 0.06
Nodes (61): badChars(), cleanValue(), createApp(), issueAuthToken(), sendAuthToken(), crypto, emailShapeOk(), express (+53 more)

### Community 8 - "order-actions.test.ts"
Cohesion: 0.06
Nodes (30): WhatsAppCatalogDeps, CatalogService, BackendCreateOrderInput, BackendCreateOrderResult, BackendOrderState, BackendPaymentInput, BackendPaymentResult, createStoreBackend() (+22 more)

### Community 9 - "runtime-settings.ts"
Cohesion: 0.06
Nodes (36): AssistantDeps, AiProviders, AppDeps, Repositories, assertSafeUrl(), createSafeFetch(), isPrivateAddress(), isPrivateV4() (+28 more)

### Community 10 - "scheduler.js"
Cohesion: 0.05
Nodes (52): asChannelArray(), BULKPUBLISH_PLATFORMS, bulkpublishPlatform(), channelIdOf(), duePosts(), karachiFmt, karachiToday(), mcpInner() (+44 more)

### Community 11 - "cycle10.test.js"
Cohesion: 0.04
Nodes (50): bulkpublishFetch(), bulkpublishHttpHandler(), bulkpublishResponse(), CHANNELS, PLATFORM_KEYS, assert, crypto, ENC_KEY (+42 more)

### Community 12 - "cycle5.test.js"
Cohesion: 0.05
Nodes (45): crypto, decryptToken(), loadKey(), rotateToken(), rotateAll(), startScheduler(), app, db (+37 more)

### Community 13 - "OmniSocial — Changelog"
Cohesion: 0.04
Nodes (57): Backend — 2026-12-12 (entry baad mein add hui, is liye aakhir mein hai), Competitor research ke baad behtariyan — 2026-12-12, Complete platform recheck — 2026-12-12, Connect aik baar + Team, Cycle 10 — 2026-12-12, Cycle 11 — 2026-12-12, Cycle 12 — 2026-12-12, Cycle 13 — 2026-12-12 (+49 more)

### Community 14 - "AppConfig"
Cohesion: 0.08
Nodes (29): ws, main(), check(), customerValue, jsonFetch(), JsonResponse, main(), webhookPayload() (+21 more)

### Community 15 - "connectors.ts"
Cohesion: 0.08
Nodes (25): asRecord(), candidateBases(), createConnector(), currencyRequired(), CustomApiBackend, detectConnector(), feedProblem(), feedUnavailable() (+17 more)

### Community 16 - "cycle33.test.js"
Cohesion: 0.04
Nodes (46): fs, loadEnv(), path, assert, call(), crypto, ENC_KEY, fs (+38 more)

### Community 17 - "shared/src/index.ts"
Cohesion: 0.07
Nodes (38): MemoryAiAudit, MemoryAiSettings, MemoryContacts, Row, AiAuditRepository, AiDraftListFilter, AiSettingsRepository, ContactRepository (+30 more)

### Community 18 - "mcp-server.js"
Cohesion: 0.07
Nodes (52): API endpoints (70 endpoints in total, 71 paths including the health alias), Files, Going live (free options), badChars(), badHandleShape(), bumpSync(), callTool(), checkPlatformLimit() (+44 more)

### Community 19 - "charCount"
Cohesion: 0.14
Nodes (53): addCustomItem(), addInbox(), addMediaLink(), addOutreach(), addStat(), _arr(), backendPullInner(), badHandleShape() (+45 more)

### Community 20 - "renderPosts"
Cohesion: 0.09
Nodes (53): addDaysISO(), addHistory(), addPost(), addPostInner(), askConfirm(), bulkDelete(), bulkStatus(), calDay() (+45 more)

### Community 21 - "OmniSocial — 150 Issues / Improvements"
Cohesion: 0.04
Nodes (52): Accessibility (113–122), AI look (35–40), Backend (61–80), Buttons (41–48), Copy (27–34), Cycle 10 (Agent 10, 2026-12-12), Cycle 11 (Agent 11, 2026-12-12), Cycle 12 (Agent 12, 2026-12-12) (+44 more)

### Community 22 - "connect-team.js"
Cohesion: 0.09
Nodes (47): audit(), badChars(), badQuery(), cleanExternalId(), cleanScopes(), crypto, emailShapeOk(), ensureWorkspace() (+39 more)

### Community 23 - "toast"
Cohesion: 0.11
Nodes (48): acceptInvite(), acceptInviteInner(), addAccountConnect(), addUtm(), applyInviteHash(), askPrompt(), backendAuth(), backendAuthInner() (+40 more)

### Community 24 - "AssistantService"
Cohesion: 0.11
Nodes (9): aiRouter(), asyncRoute(), serviceError(), AiError, AssistantService, autoSendKey(), validateGrounding(), AiDraftRepository (+1 more)

### Community 25 - "db.js"
Cohesion: 0.06
Nodes (35): { DatabaseSync }, fs, migrate(), MIGRATIONS, openDb(), path, db, [email, argPassword, ...extraArgs] (+27 more)

### Community 26 - "ref_node_assert"
Cohesion: 0.05
Nodes (31): assert, { test, before, after }, today, analyticsPayload, app, assert, crypto, db (+23 more)

### Community 27 - "app.ts"
Cohesion: 0.10
Nodes (24): buildApp(), createApp(), log, healthRouter(), asyncRoute(), inboxRouter(), EventBroadcaster, InboxService (+16 more)

### Community 28 - "environment"
Cohesion: 0.05
Nodes (42): build, depends_on, environment, ports, restart, context, postgres, redis (+34 more)

### Community 29 - "Settings.tsx"
Cohesion: 0.12
Nodes (36): AiForm, checkAi(), checkWhatsApp(), connectAi(), connectWhatsApp(), createKnowledge(), deleteKnowledge(), disconnectAi() (+28 more)

### Community 30 - "plural"
Cohesion: 0.11
Nodes (38): addBio(), bulkCopy(), cmdData(), copyBio(), copyBioLink(), copyPost(), copyText(), cycleInbox() (+30 more)

### Community 31 - "createMemoryRepositories"
Cohesion: 0.11
Nodes (23): vitest, BuiltApp, seedOwner(), createMemoryRepositories(), DASHBOARD_CSP, makeConfig(), setup(), makeConfig() (+15 more)

### Community 32 - "prisma-compute/package.json"
Cohesion: 0.07
Nodes (30): alchemy, prisma, @prisma/composer, @prisma/composer-prisma-cloud, description, devDependencies, alchemy@2.0.0-beta.78, prisma@8.0.0-rc.18 (+22 more)

### Community 33 - "web/package.json"
Cohesion: 0.09
Nodes (27): react-dom, @types/react, @types/react-dom, vite, @vitejs/plugin-react, dependencies, react@^18.3.1, react-dom@^18.3.1 (+19 more)

### Community 34 - "App.tsx"
Cohesion: 0.13
Nodes (22): react, ApiError, approvePayment(), clearToken(), downloadInvoice(), fetchMediaObjectUrl(), getToken(), listPayments() (+14 more)

### Community 35 - "clone"
Cohesion: 0.11
Nodes (9): clone(), MemoryDrafts, MemoryOrders, MemoryProducts, MemorySyncLog, ProductRepository, SyncLogRepository, mapBackendProduct() (+1 more)

### Community 36 - "icons.tsx"
Cohesion: 0.16
Nodes (25): getMetrics(), getReadiness(), listAudit(), Icon(), IconBot(), IconChat(), IconDashboard(), IconInbox() (+17 more)

### Community 37 - "connectPlatform"
Cohesion: 0.14
Nodes (27): accountsForPlatform(), anyConnectedPlatform(), basePlatform(), connectPlatform(), connectRows(), connFor(), connKey(), connStatus() (+19 more)

### Community 38 - "Flows A-to-Z"
Cohesion: 0.07
Nodes (26): 10. Library, bio links, backup, 11. Backend login/sync (optional), 12. Backend API aur scheduler, 13. MCP server, 14. Website, 15. Aam usool, 16. Saaray social connections, aik baar, 17. Team, roles ke saath (+18 more)

### Community 39 - "store.routes.ts"
Cohesion: 0.14
Nodes (18): Express, Request, requireAuth(), authRouter(), log, AuthService, AuthUser, LoginResult (+10 more)

### Community 40 - "renderPreview"
Cohesion: 0.15
Nodes (26): addTagSet(), applyComposerDraft(), applyTryIt(), avatarTextColor(), clearComposerDraftStorage(), collectComposerDraft(), draftHasContent(), editPost() (+18 more)

### Community 41 - "esc"
Cohesion: 0.15
Nodes (25): assigneeChip(), calCell(), calMove(), calVisible(), charParts(), delMediaLink(), errorRow(), esc() (+17 more)

### Community 42 - "Orders.tsx"
Cohesion: 0.13
Nodes (24): confirmOrder(), getOrderTemplates(), listLocalOrders(), markOrderPaid(), messageOrderCustomer(), rejectOrder(), syncOrderBackend(), syncOrderStatuses() (+16 more)

### Community 43 - "OmniSocial — Flow Logic (pehle logic, phir design)"
Cohesion: 0.08
Nodes (23): Ab bhi baqi hai, sach, Data kahan rehta hai, sach, Flow 10 — Analytics, Flow 11 — Library, bio, backup, Flow 12 — Backend login aur sync, Flow 13 — MCP server, Flow 14 — Website, Flow 15 — Notifications aur roz ka istemal (+15 more)

### Community 44 - "client.ts"
Cohesion: 0.17
Nodes (19): addToWhatsAppCatalog(), apiFetch(), checkWhatsAppCatalog(), connectWhatsAppCatalog(), disconnectWhatsAppCatalog(), getWhatsAppCatalog(), LoginResponse, refreshWhatsAppCatalog() (+11 more)

### Community 45 - "Inbox.tsx"
Cohesion: 0.17
Nodes (22): approveDraft(), getConversationAutoSend(), listConversations(), listDrafts(), listMessages(), markConversationRead(), muteConversation(), rejectDraft() (+14 more)

### Community 46 - "OmniSocial Design Checklist — 100 cheezain"
Cohesion: 0.10
Nodes (19): Accessibility, AI slop patterns, Components aur states, Consistency, Copy aur awaz, Counts, Fix batch D (2026-12-12), Forms (+11 more)

### Community 47 - "logger.ts"
Cohesion: 0.15
Nodes (12): createLogger(), currentThreshold(), LEVEL_ORDER, logger, LogLevel, redactString(), redactValue(), Broadcaster (+4 more)

### Community 48 - "scripts"
Cohesion: 0.10
Nodes (19): description, engines, node, name, private, scripts, build, deploy:compute (+11 more)

### Community 49 - "KnowledgeEntry"
Cohesion: 0.16
Nodes (6): AssistantContext, MemoryKnowledge, mapKnowledge(), PgKnowledge, KnowledgeRepository, KnowledgeEntry

### Community 50 - "backend/package.json"
Cohesion: 0.12
Nodes (17): dependencies, express@^4.19.2, description, engines, node, express, main, name (+9 more)

### Community 51 - "PaymentVerificationRecord"
Cohesion: 0.18
Nodes (6): MemoryPaymentVerifications, mapPayment(), optionalNumber(), PgPaymentVerifications, PaymentVerificationRepository, PaymentVerificationRecord

### Community 52 - "WhatsAppMessage"
Cohesion: 0.21
Nodes (5): MemoryMessages, mapMessage(), PgMessages, MessageRepository, WhatsAppMessage

### Community 53 - "StoreConnect.tsx"
Cohesion: 0.18
Nodes (17): ConnectorInput, SavedConnection, connectStore(), disconnectStore(), listCatalogProducts(), listSyncLog(), previewStoreConnection(), StoreConnectionInput (+9 more)

### Community 54 - "Har competitor, tafseel se"
Cohesion: 0.12
Nodes (16): 10. PostFast, 1. Buffer, 2. Later, 3. Hootsuite, 4. Metricool, 5. SocialBee, 6. Publer, 7. Postiz (+8 more)

### Community 55 - "OmniSocial Design System"
Cohesion: 0.12
Nodes (15): Accessibility, Colors (graphite ramp + one accent), Components, Design checklist pass (2026-12-12), Direction, Do / Don't (Unslop rules), Layout and breakpoints, OmniSocial Design System (+7 more)

### Community 56 - "dependencies"
Cohesion: 0.12
Nodes (16): dotenv, ioredis, jsonwebtoken, pdfkit, pg, dependencies, dotenv@^16.6.1, express@^4.21.2 (+8 more)

### Community 57 - "cycle28.test.js"
Cohesion: 0.13
Nodes (12): app, assert, db, fs, http, os, path, refreshPayload (+4 more)

### Community 58 - "UserRepository"
Cohesion: 0.16
Nodes (5): MemoryUsers, nowIso(), mapUser(), UserRecord, UserRepository

### Community 59 - "compilerOptions"
Cohesion: 0.13
Nodes (14): compilerOptions, esModuleInterop, forceConsistentCasingInFileNames, lib, module, moduleResolution, outDir, resolveJsonModule (+6 more)

### Community 60 - "compilerOptions"
Cohesion: 0.13
Nodes (14): compilerOptions, declaration, declarationMap, forceConsistentCasingInFileNames, lib, module, moduleResolution, outDir (+6 more)

### Community 61 - "cycle32.test.js"
Cohesion: 0.14
Nodes (12): analyticsPayload, app, assert, db, fs, os, path, root (+4 more)

### Community 62 - "README.md"
Cohesion: 0.14
Nodes (8): Is tool mein istemal honay walay tools/skills, Showing status from hosted OmniSocial, Steps to run it, Test mode and Live mode, Tests, What is inside OmniSocial, What this is not, WhatsApp automation tool

### Community 63 - "MCP Connect — connect all your social accounts to AI with BulkPublish"
Cohesion: 0.14
Nodes (14): All platforms, with the truth about MCP support, Antigravity, Cursor / other clients, Daily work you can do by speaking after connecting, MCP Connect — connect all your social accounts to AI with BulkPublish, Muse / Muse, Safety rules, Step 1 — BulkPublish free account (+6 more)

### Community 64 - "OmniSocial — Product Overview"
Cohesion: 0.14
Nodes (13): Data and privacy, Done, Features, Later, MCP integration, Next step, OmniSocial — Product Overview, Pricing (+5 more)

### Community 65 - "devDependencies"
Cohesion: 0.14
Nodes (14): tsx, @types/jsonwebtoken, @types/pdfkit, @types/ws, @vitest/coverage-v8, devDependencies, tsx@^4.19.2, @types/jsonwebtoken@^9.0.7 (+6 more)

### Community 66 - "OmniSocial — Skills aur MCP Applied"
Cohesion: 0.14
Nodes (13): A) Asal mein implement hua, B) Relevant nahi, wajah ke saath, C) Complete recheck (2026-12-12, baad wala pass), C) Is pass mein code mein jo naya implement hua (2026-12-12), D) Jo ab bhi Asad ke step hain (code se nahi ho sakta), Design, E) @aiagently "100 Things to Install in Claude" (2026-12-12), F) Dobara check (2026-12-12 raat, Asad ke kehnay par) (+5 more)

### Community 67 - "compilerOptions"
Cohesion: 0.14
Nodes (13): compilerOptions, forceConsistentCasingInFileNames, isolatedModules, jsx, lib, module, moduleResolution, noEmit (+5 more)

### Community 68 - "shared/package.json"
Cohesion: 0.15
Nodes (13): devDependencies, typescript@^5.7.2, exports, typescript, main, name, private, scripts (+5 more)

### Community 69 - "WhatsApp Automation Tool (v1.0)"
Cohesion: 0.14
Nodes (13): Alternative: environment variables, Configuration, Connect everything from Settings (no environment variables), Data safety, Layout, Orders: who does what, Phases, Production checklist status (+5 more)

### Community 70 - "user100.js"
Cohesion: 0.18
Nodes (12): ARCH, call(), {createApp}, future, {openDb}, path, personas, PLATFORMS (+4 more)

### Community 71 - "cycle23.test.js"
Cohesion: 0.17
Nodes (11): assert, call(), crypto, ENC_KEY, fs, os, path, providerPayload (+3 more)

### Community 72 - "cycle37.test.js"
Cohesion: 0.15
Nodes (10): app, assert, db, fs, os, path, root, server (+2 more)

### Community 73 - "Conversation"
Cohesion: 0.27
Nodes (3): MemoryConversations, ConversationRepository, Conversation

### Community 74 - "cycle29.test.js"
Cohesion: 0.17
Nodes (10): app, assert, db, fs, os, path, root, server (+2 more)

### Community 75 - "OmniSocial — Final Report (2026-12-12)"
Cohesion: 0.17
Nodes (11): Asad ne jo jo diya, sab check hua (jo baqi hai wo akhir mein saaf hai), Asal mein implement hue, Baqi sirf Asad ke step, Final update — 2026-12-12 shaam (end-to-end), Final verify (is hissay ke likhnay ke waqt, purani ginati), Git walay MCP, skills aur agents — list aur istemal, Kul kitne issue fix hue, Last post: @aiagently "100 Things to Install in Claude" (+3 more)

### Community 76 - "AuditLogEntry"
Cohesion: 0.27
Nodes (5): MemoryAuditLog, mapAuditLog(), PgAuditLog, AuditLogRepository, AuditLogEntry

### Community 77 - "InMemoryQueue"
Cohesion: 0.20
Nodes (5): InMemoryQueue, Job, JobHandler, JobName, JobQueue

### Community 78 - "compilerOptions"
Cohesion: 0.17
Nodes (11): compilerOptions, allowImportingTsExtensions, module, moduleResolution, noEmit, resolveJsonModule, skipLibCheck, strict (+3 more)

### Community 79 - "cycle16.test.js"
Cohesion: 0.20
Nodes (10): assert, call(), crypto, ENC_KEY, fs, os, path, register() (+2 more)

### Community 80 - "cycle18.test.js"
Cohesion: 0.20
Nodes (10): assert, call(), crypto, ENC_KEY, fs, os, path, register() (+2 more)

### Community 81 - "cycle19.test.js"
Cohesion: 0.20
Nodes (10): assert, call(), crypto, ENC_KEY, fs, os, path, register() (+2 more)

### Community 82 - "OmniSocial — Onboarding (for new users)"
Cohesion: 0.18
Nodes (11): A simple plan for the first week, If something goes wrong, OmniSocial — Onboarding (for new users), Optional: backend sync (not required), Step 0 — Open the tool (1 minute), Step 1 — Connect accounts (5-10 minutes, optional), Step 2 — Write your first post (2 minutes), Step 3 — Schedule and calendar (2 minutes) (+3 more)

### Community 83 - "website.js"
Cohesion: 0.29
Nodes (6): avatarTextColor(), escHtml(), graphemeOver(), pvTags(), renderTry(), sliceGraphemes()

### Community 84 - "scripts"
Cohesion: 0.18
Nodes (11): scripts, backup, build, dev, migrate, restore, smoke, start (+3 more)

### Community 85 - "status-cors.ts"
Cohesion: 0.29
Nodes (6): isStatusOriginAllowed(), parseStatusOrigins(), STATUS_PATHS, statusCors(), FakeRes, run()

### Community 86 - "cycle14.test.js"
Cohesion: 0.24
Nodes (9): assert, call(), crypto, ENC_KEY, fs, join(), path, register() (+1 more)

### Community 87 - "cycle15.test.js"
Cohesion: 0.22
Nodes (9): assert, call(), crypto, ENC_KEY, fs, path, register(), root (+1 more)

### Community 88 - "Connect once, disconnect whenever you like, team alongside"
Cohesion: 0.20
Nodes (9): Adding a team, All platforms, with the truth about MCP support, API summary, Connect once, disconnect whenever you like, team alongside, Disconnect, whenever you like, How the connection stays saved, Roles, Security accounting (+1 more)

### Community 89 - "api/package.json"
Cohesion: 0.20
Nodes (9): @types/pg, description, @types/node@^22.10.2, @types/pg@^8.11.10, @types/node, main, name, private (+1 more)

### Community 90 - "OmniSocial — 100 Users Real-World Test"
Cohesion: 0.20
Nodes (9): 100 personas (10 qism x 10), Alag real-world scenarios, Files, Har persona ka flow jo test hua, Issue jo milay aur fix hue (3), Nateeja, OmniSocial — 100 Users Real-World Test, Real-world maslay wala round (Asad ki hidayat par) (+1 more)

### Community 91 - "OmniSocial — Saari Checklists, Platforms aur Tools se Check"
Cohesion: 0.22
Nodes (8): 1. Checklists jo Asad ne banwayin, 2. Git repos jo Asad ne banwaye, 3. Platforms aur tools jo Asad ne banwaye, 4. Skills, MCP aur collections, Aaj ke pass mein asal mein dobara verify hua, Asad ke sirf steps, Baqi sach mein kya reh gaya, OmniSocial — Saari Checklists, Platforms aur Tools se Check

### Community 92 - "renderEmployees"
Cohesion: 0.25
Nodes (9): addEmployee(), assigneeOf(), changeEmployeeRole(), cleanPhone(), editEmployee(), empRoleOptions(), removeEmployee(), renderEmployees() (+1 more)

### Community 93 - "OmniSocial — Launch, Asad's steps only"
Cohesion: 0.22
Nodes (8): Launch is done when all of these are ticked, OmniSocial — Launch, Asad's steps only, Step 1 — Turn on GitHub Pages, Step 2 — BulkPublish account and OAuth for each social once, Step 3 — Deploy the backend on Render (optional, for sync/team/scheduler), Step 4 — Sitemap in Google Search Console and Bing, Step 5 — First test post, Step 6 — Team invite

### Community 94 - "OmniSocial — All Your Social Accounts, One Place"
Cohesion: 0.22
Nodes (9): Design System, Files, Going live on GitHub Pages (one-time step), MCP — running it from an AI assistant, OmniSocial — All Your Social Accounts, One Place, Product pack — where to start, Remaining work, Tool (`index.html`) (+1 more)

### Community 95 - "OmniSocial — AI Agent Teams Plan"
Cohesion: 0.25
Nodes (7): 1. Market Research Agents, 2. Growth Planner Agents, 3. Creative Studio Agents, 4. Meta Ads Agents, 5. Outreach Agents, OmniSocial — AI Agent Teams Plan, Rules (har team par laagu)

### Community 96 - "OmniSocial SEO Check — Asad ki checklist se"
Cohesion: 0.25
Nodes (7): Baqi kaam (live honay ke baad), Is audit mein fix kiya gaya (6 items partial se done), Is check mein fix kiya gaya, Jo sirf live honay ke baad hoga (missing 22 ki asal wajah), Live haal (Cycle 5, 2026-12-12), Local audit 2026-12-12 (live honay se pehle, Issue 102 ka local hissa), OmniSocial SEO Check — Asad ki checklist se

### Community 97 - "OmniSocial — Complete Platform Report"
Cohesion: 0.29
Nodes (6): Asad ke sirf steps, Is recheck mein kya fix hua, OmniSocial — Complete Platform Report, Platform mein kya kya hai (kul counts), Recheck mein kya verify hua, Sach: jo abhi nahi hai (roadmap, jhoota dawa nahi)

### Community 98 - "MCP Setup — all socials through one MCP"
Cohesion: 0.29
Nodes (6): MCP Setup — all socials through one MCP, Note, Option 1 — BulkPublish (FREE, recommended), Option 2 — Upload-Post MCP, Option 3 — PostFast MCP, Steps

### Community 99 - "Architecture"
Cohesion: 0.29
Nodes (6): Architecture, Data flow for an inbound customer message (Phase 2, live), Guided checkout flow (Phase 3, live), Modules (apps/api/src), Payment flow (target, Phase 3 and 4), Security notes

### Community 100 - "Putting the tool online (permanent hosting)"
Cohesion: 0.29
Nodes (6): After it is online: connect everything from the dashboard, Option A: Prisma Compute (free plan, what this tool is deployed on), Option B: Render (everything works, paid), Option C: any Docker host (VPS, Railway, Fly.io), Putting the tool online (permanent hosting), Things to know

### Community 101 - "Operations runbook"
Cohesion: 0.29
Nodes (6): Backup and restore, Checking the state of the tool, Common situations, Logs, Operations runbook, Shutdown and restart

### Community 102 - "Design Reference — Pinterest se inspiration"
Cohesion: 0.33
Nodes (5): Design Reference — Pinterest se inspiration, Kahan apply hua, Kya dekha, Kya nahi liya, aur kyun, Patterns jo liye

### Community 103 - "mcp.json"
Cohesion: 0.33
Nodes (5): OMNI_USER_ID, node, omnisocial, postfast, upload-post

### Community 104 - "ko bhi hashtag gin-ti thi, pehlay comment walay hashtag"
Cohesion: 0.33
Nodes (5): Cycle 40 — gehra dobara review, aakhri cycle (957–976), Final pass — baqi 2 khulay + naya scan (2026-12-12 raat), Final summary — 40 cycles ka hisaab (2026-12-12), Ginati (sach wala hisaab), ko bhi hashtag gin-ti thi, pehlay comment walay hashtag

### Community 105 - "OmniSocial — QA Report (2026-12-12)"
Cohesion: 0.33
Nodes (5): Broken milay aur fix hue (18), Kya check hua, OmniSocial — QA Report (2026-12-12), Sach jo baqi hai, Tests

### Community 106 - "OmniSocial Security"
Cohesion: 0.33
Nodes (5): Hadain (sach wali baat), Kya check kiya gaya (2026-12-12 final sweep), Masla mile to, OmniSocial Security, Optional backend ki security

### Community 108 - "Basic missing cheezain — product owner audit (2026-12-12)"
Cohesion: 0.50
Nodes (3): Ab bhi missing hai, sach, Basic missing cheezain — product owner audit (2026-12-12), Flow mein jo ulta tha

## Knowledge Gaps
- **2 isolated node(s):** `node`, `OMNI_USER_ID`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1302 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **10 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Are the 11 inferred relationships involving `buildApp()` (e.g. with `.getAutoReplyAll()` and `.getDraftMode()`) actually correct?**
  _`buildApp()` has 11 INFERRED edges - model-reasoned connections that need verification._
- **What connects `node`, `OMNI_USER_ID` to the rest of the system?**
  _2 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `app.js` be split into smaller, more focused modules?**
  _Cohesion score 0.02445302445302445 - nodes in this community are weakly interconnected._
- **Should `LocalOrder` be split into smaller, more focused modules?**
  _Cohesion score 0.05235103750237959 - nodes in this community are weakly interconnected._
- **Should `StubWhatsAppAdapter` be split into smaller, more focused modules?**
  _Cohesion score 0.0498989898989899 - nodes in this community are weakly interconnected._
- **Should `ref_node_path` be split into smaller, more focused modules?**
  _Cohesion score 0.026039178213091256 - nodes in this community are weakly interconnected._
- **Should `whatsapp-catalog.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05613951266125179 - nodes in this community are weakly interconnected._