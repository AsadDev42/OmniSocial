# OmniSocial product handbook
[Main workspace, verification and open requirements](MAIN-VERIFICATION.md)
[Changes, usage and verification](../../CHANGES.md)


Start with the [current A–Z revamp plan](REVAMP-ROADMAP.md) and the [owner flow blueprint](OWNER-FLOW-BLUEPRINT.md). The public website is a separately reviewed lane. A marketing change must not advertise unverified app or provider functionality. The approved OmniSocial logo and favicons are final and stay unchanged.

| Document | Use it for |
|---|---|
| [REVAMP ROADMAP](REVAMP-ROADMAP.md) | Current order of work, protected decisions and release gates |
| [OWNER FLOW BLUEPRINT](OWNER-FLOW-BLUEPRINT.md) | Ten user journeys, canonical routes and the first navigation repair |
| [FOUR-TOOL PARITY](FINAL-FOUR-TOOL-PARITY.md) | Verified competition evidence and 21 open capability tracks |
| [WHATSAPP CONNECTION PLAN](WHATSAPP-CONNECTION-PLAN.md) | Phone-led Business app setup, manual Meta setup and automation gates |
| [HOSTED BACKEND HANDOFF](HOSTED-BACKEND-HANDOFF.md) | Deployable source, safe host choices, and deferred checks |
| [PROGRESS](PROGRESS.md) | What's fixed, what was run, blockers and next work |
| [CURRENT RELEASES](CURRENT-RELEASES.md) | Recent main releases, scope, proof, and verification boundaries |
| [ANTI-SLOP QA](QA-ANTI-SLOP-DEC-16.md) | Ten review lanes, genuine failures, and current evidence |
| [FEEDBACK](FEEDBACK.md) | Owner decisions and corrections, including superseded directions |
| [REQUIREMENTS](REQUIREMENTS.md) | Product scope, constraints and delivery order |
| [BUILD PLAN](BUILD-PLAN.md) | Owner requirements mapped to current journeys, acceptance gates, and release order |
| [FEATURES](FEATURES.md) | Existing and planned functionality, essential actions and completion checks |
| [FLOWS](FLOWS.md) | Start-to-finish workflows grouped by job |
| [PRO UI CHECKLIST](UI-DESIGNER-CHECKLIST.md) | Start-to-finish user journeys, overlap checks, hierarchy and evidence |
| [UI](UI.md) | Shared primitives, navigation and state rules |
| [ACTION INVENTORY](ACTION-INVENTORY.md) | Complete frontend action inventory, 3-group IA spine, No-Repeat Rule violation register, and state transition locks |
| [Human touch](HUMAN-TOUCH.md) | Natural English (`/humanizer` copy standard), Two-Layer QA rules, visual direction, and paused creative audio notes |
| [OWNER BUILD PLAYBOOK](OWNER-BUILD-PLAYBOOK.md) | Locked design, skill routing and per-chunk release evidence |
| [SKILLS](SKILLS.md) | Skills used, what they changed, and verification limits |
| [DIAGRAMS](diagrams/README.md) | Editable Draw.io user flows, technical architecture, and 25-table SQLite ER diagrams |
| [SPEC-KIT CONSTITUTION](../../.specify/memory/constitution.md) | Project constitution, feature specs, technical plans, and data model (`.specify/`) |
| [COMPETITORS](COMPETITORS.md) | Direct competitors, specialist references, and product decisions |
| [BUFFER PARITY](BUFFER-PARITY.md) | Complete feature-by-feature parity audit for Buffer (`buffer.com`) and `buffer.so` (multi-location scheduling), disk status, and `$0/mo` build plan |
| [POSTIZ PARITY](POSTIZ-PARITY.md) | Complete 30-channel, AI Agents/MCP/CLI, and feature-by-feature parity audit for Postiz (`postiz.com`), disk status, and `$0/mo` build plan |
| [DEEP RESEARCH (2026-12-14)](DEEP-RESEARCH-2026-12-14.md) | Pre-Wave-1 baseline research: competitive teardown, disk parity audit, `$0/mo` architecture, and P0/P1/P2 roadmap (post-Wave-1 fixes such as `v26.0`, companion write routes, and 100 MB local media are tracked in [PROGRESS](PROGRESS.md)) |
| [MODEL QA AUDIT (2026-12-17)](QA-MODEL-AUDIT-2026-12-17.md) | Independent 10-domain Model QA audit, severity-rated findings, and verified fixes across OmniSocial's 5 AI, verification, and analytical models |
| [WORKFLOW REGISTRY & SPECS](../workflows/REGISTRY.md) | 4-view Workflow Registry (75 workflows across Backend, Scheduler, WhatsApp Companion, and Frontend) and 6 build-ready workflow tree specifications |
| [QA](QA.md) | Evidence register: product, technical and independent rejection criteria |

Existing [acceptance matrix](../../STUDIO-FLOW-REQUIREMENTS.md), [design tokens and components](../../STUDIO-SYSTEM.md), [review ledger](../reports/REVAMP-48-REVIEW.md), [capability list](../../REQUIREMENTS.md), [platform rules](../../FLOW-LOGIC.md) and [OpenSpec](../../openspec/) remain useful references. Do not overwrite earlier QA evidence with new counts. Update this index and the relevant product/QA/spec files in the same PR as any behavior change. If two documents disagree, reconcile against the latest owner feedback and the current code, and record what is **required** separately from what is **implemented**.

[First-run action inventory](ACTIONS.md) covers desktop and mobile navigation.
[Competitor workspace flow audit](COMPETITOR-WORKSPACE-FLOW-AUDIT.md) compares all ten requested competitors and records action acceptance gates.

### WhatsApp phone search

[WhatsApp phone search](FLOWS.md#whatsapp-phone-search) covers formatting and filter behavior.
