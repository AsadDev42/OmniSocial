# OmniSocial product workflow

From the project root:
- Activate repo Git hooks once: `node scripts/setup-hooks.mjs` (enforces Conventional Commits / optional Jira IDs and runs the fast gate before push).
- Run the unified verification gate anytime (Windows, macOS, Linux): `node scripts/workflow-gate.mjs --fast` (or `--full` to include backend, release smoke, and WhatsApp companion suites).
- Install pinned local skills (Unix/Git Bash): `sh tools/product-workflow/install.sh` (or install OpenSpec alone cross-platform via `npm ci --prefix tools/product-workflow --ignore-scripts --no-audit --no-fund`). Requires Git, Python 3, and Node 22.13+ (or 24+). OpenSpec is a dev dependency here, not in the browser or backend. The generated skills are ignored by Git; the installer, lockfile, and specs are versioned. See [`docs/WORKFLOW.md`](../../docs/WORKFLOW.md) for the complete Git, Jira/Issue traceability, and release SOP.

## Before implementing a feature

1. **Skill Router (Auto-Discovery):** Scan installed project and global skills before guessing. Select the narrowest matching main skill + support skills (e.g., `3d-web-experience` + `threejs-performance` for WebGL website scenes) and follow their gates completely.
2. **Spec-Kit (`.specify/`):** Check [`.specify/memory/constitution.md`](../../.specify/memory/constitution.md) first. For new tracks or architectural features, maintain `.specify/specs/<feature>/{spec.md,plan.md,data-model.md,tasks.md}` (`Constitution → Spec → User Flows → Technical Plan → Tasks`) before writing code.
3. **Visual Flows & Architecture (Draw.io + Excalidraw):** Update or add editable `.drawio` diagrams in [`docs/product/diagrams/`](../../docs/product/diagrams/README.md) (`user-flows.drawio`, `technical-architecture.drawio`, `database-er.drawio`) and use Excalidraw canvases for interactive user-flow/wireframe alignment before multi-surface edits.
4. **Superpowers:** Define the user, complete journey, empty/error states, Global Constraints, Review Focus (top 5 edge cases), and acceptance gates. Read `.agents/skills/writing-plans/SKILL.md`; create a small, testable TDD plan in `docs/superpowers/plans/` before application code.
5. **UI/UX Pro Max:** For user-facing work, query the local search tool (`scripts/search.py`), then reconcile the results against `DESIGN-SYSTEM.md`, existing design tokens, the locked white-first `shadcn/ui` + Geist + violet accent, accessibility, and viewport requirements. Never replace locked brand rules with generic tool suggestions.
6. **OpenSpec:** Create a proposal, design, delta spec, and tasks under `openspec/changes/<change>/`. Write the expected frontend, API, persistence, and permission behavior—plus explicitly unchanged surfaces. Validate cross-platform with `node scripts/workflow-gate.mjs --fast` (or `npm run --prefix tools/product-workflow spec -- validate <change> --strict` with `OPENSPEC_TELEMETRY=0`). Implement against the tasks and verify real flows (Product QA + Technical QA separately) before calling a change complete. Never treat the spec itself as a runtime enforcement mechanism.

## Keep context between sessions

- At the start, read `.specify/memory/constitution.md`, the current OpenSpec change, the last unchecked task, `DESIGN-SYSTEM.md`, and the relevant diagram in `docs/product/diagrams/`. Trace the task from entry point to persisted outcome before editing.
- Record the page and route, related buttons and links, UI states, API request/response and role checks, storage schema/data ownership, migration impact, and regression tests in the proposal. Mark unaffected layers explicitly.
- Reuse existing components and tokens. Don't remove working flows, rename API fields, change permissions, or drop/replace tables as part of an unrelated feature. A breaking or destructive change needs a separately approved spec, data migration, compatibility plan, rollback plan, and test-fixture evidence.
- Implement one module at a time. Save the tasks, tests actually run, unverified cases, and the next task so a fresh session can resume without reconstructing history. Don't mark a module complete if a user cannot finish its flow.

## Verified Examples

### Publishing status (Pilot)
- Superpowers: [implementation plan](../../docs/superpowers/plans/2026-12-14-verify-publishing-status-contract.md).
- UI/UX Pro Max: ran the design-system query `social scheduling dashboard minimal` and UX query `keyboard focus status feedback responsive` with the installed skill. Kept neutral surfaces and approved violet, visible focus, clear status text, and reduced motion. Rejected the generic green accent and monospace headings.
- OpenSpec: [pilot change](../../openspec/changes/archive/2026-12-14-verify-publishing-status-contract/). Covers Compose, API, and SQLite vocabulary plus the Queue's Ready wording.
- Test: `node --test backend/test/scan-fix.test.js` (backend dependencies required).

### Website Three.js 3D Stage & Spec-Driven Upgrade (2026-12-17)
- Spec-Kit: [`.specify/memory/constitution.md`](../../.specify/memory/constitution.md) + [`.specify/specs/001-website-threejs-3d/`](../../.specify/specs/001-website-threejs-3d/spec.md).
- Draw.io & Excalidraw: [`docs/product/diagrams/`](../../docs/product/diagrams/README.md) (`user-flows.drawio`, `technical-architecture.drawio`, `database-er.drawio`).
- Superpowers: [implementation plan](../../docs/superpowers/plans/2026-12-17-website-threejs-3d-stage.md).
- UI/UX Pro Max: queried `ux` (`reduced motion`, `motion sensitivity`, `excessive motion`) and `landing` (`interactive 3d`, `minimal`); kept locked white-first `shadcn/ui` + Geist + violet tokens, Pause/Play control, non-hijacked scroll, and static fallback; rejected dark-only hero overrides and scroll-jacking.
- OpenSpec: [`openspec/changes/website-threejs-3d-stage/`](../../openspec/changes/website-threejs-3d-stage/proposal.md), validated with `--strict`.
- Test: `node --test backend/test/website-threejs.test.js` + `python scripts/qa_approved_identity.py` + multi-width headless Chrome verification (`320 / 390 / 768 / 1440` Light & Dark).

Upstream repositories: [Superpowers](https://github.com/obra/superpowers), [UI/UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill), [OpenSpec](https://github.com/Fission-AI/OpenSpec), [Spec-Kit](https://github.com/github/spec-kit), [Excalidraw MCP](https://github.com/excalidraw/excalidraw-mcp), and [Draw.io MCP](https://github.com/jgraph/drawio-mcp).
