# OmniSocial product workflow

From the project root, run `sh tools/product-workflow/install.sh`. Requires Git, Python 3, and Node 22.20+ with npm. It installs pinned Superpowers and UI/UX Pro Max skills for this checkout only and configures OpenSpec for Codex in English. OpenSpec is a dev dependency here, not in the browser or backend. The generated skills are ignored by Git; the installer, lockfile, and specs are versioned.

## Before implementing a feature

1. **Superpowers:** Define the user, complete journey, empty/error states and acceptance gates. Read `.agents/skills/writing-plans/SKILL.md`; create a small, testable plan before application code.
2. **UI/UX Pro Max:** For user-facing work, query the local search tool, then reconcile the results against `STUDIO-SYSTEM.md`, existing design tokens, the approved violet accent, accessibility and viewport requirements. Don't replace brand rules with tool suggestions.
3. **OpenSpec:** Create a proposal, design, spec, and tasks. Write the expected frontend, API, persistence, and permission behavior. Validate with `OPENSPEC_TELEMETRY=0 tools/product-workflow/node_modules/.bin/openspec validate <change> --strict`. Implement against the tasks and verify real flows before calling a change complete. Never treat the spec itself as a runtime enforcement mechanism.

## Keep context between sessions

- At the start, read the current spec, the open change, the last unchecked task, and the app design tokens. Trace the task from entry point to persisted outcome before editing.
- Record the page and route, related buttons and links, UI states, API request/response and role checks, storage schema/data ownership, migration impact, and regression tests in the proposal. Mark unaffected layers explicitly.
- Reuse the existing component and tokens. Don't remove working flows, rename API fields, change permissions, or drop/replace tables as part of an unrelated feature. A breaking or destructive change needs a separately approved spec, data migration, compatibility plan, rollback plan, and test-fixture evidence.
- Implement one module at a time. Save the tasks, tests actually run, unverified cases, and the next task so a fresh session can resume without reconstructing history. Don't mark a module complete if a user cannot finish its flow.

## Pilot: publishing status

- Superpowers: [implementation plan](../../docs/superpowers/plans/2026-12-14-verify-publishing-status-contract.md).
- UI/UX Pro Max: ran the design-system query `social scheduling dashboard minimal` and UX query `keyboard focus status feedback responsive` with the installed skill. Kept neutral surfaces and approved violet, visible focus, clear status text, and reduced motion. Rejected the generic green accent and monospace headings.
- OpenSpec: [pilot change](../../openspec/changes/archive/2026-12-14-verify-publishing-status-contract/). Covers Compose, API, and SQLite vocabulary plus the Queue's Ready wording.
- Test: `node --test backend/test/scan-fix.test.js` (backend dependencies required). Includes a negative fixture for each layer. No provider, runtime, or database migration is introduced by this setup.

Upstream repositories: [Superpowers](https://github.com/obra/superpowers), [UI/UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill), and [OpenSpec](https://github.com/Fission-AI/OpenSpec).
