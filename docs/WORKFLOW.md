# OmniSocial Engineering, Git, Traceability & Release Workflow

This document is the single operating procedure (SOP) for shipping changes safely across OmniSocial's browser planner (`index.html`), Express/SQLite backend (`backend/`), WhatsApp companion (`whatsapp-tool/`), and public website (`website/`).

## 1. Optimization Impact Summary (Before vs. After)

| Metric | Previous Baseline | Optimized Workflow |
|---|---|---|
| Local pre-push verification steps | 6+ directory-prefixed manual commands across 5 packages | **1 command**: `node scripts/workflow-gate.mjs --fast` (~3s) or `--full` |
| Commit / branch / secret enforcement | 0 local hooks; 7% conventional commits; 0% ticket anchors; 6 branches tracking `origin/main` | Automated `.githooks/` (`commit-msg`, `pre-push`), `--no-track` upstream guard, secret blocker, CI PR hygiene check |
| CI platform coverage | Linux-only (`ubuntu-24.04`), no npm cache, no `@wat/web` build, `main` pushes self-cancelled | Linux + **`windows-latest`** parity, npm caching, `@wat/shared` + `@wat/api` + `@wat/web` builds, `workflow-gate --ci`, safe `main` concurrency |
| Windows CRLF drift | 138 tracked `.ts/.tsx/.yml/.yaml/.sql/.drawio` files checked out CRLF | Complete `.gitattributes` + `.editorconfig` + `.nvmrc` (`24`) |
| Zero-audit `$0/mo` direct publishing | `backend/src/direct-publishers.js` (104 KB) orphaned from scheduler | Wired end-to-end into `connect-team.js` (`POST /api/connections/direct`) and `scheduler.js` |
| Critical in-app workflow regressions | Sites version rollback stripped snapshots; Backup restore aborted on any in-tab edit; 3 broken `OmniTasks` jumps; false overdue notifications; WhatsApp reply/takeover/scope bugs | All fixed and locked by automated regression tests (`backend/test/workflow-optimization.test.js`) |

---

## 2. One-Time Local Setup

```bash
# Activate repo-tracked Git hooks (Windows, macOS, Linux)
node scripts/setup-hooks.mjs

# Optional: enforce mandatory Jira task IDs locally on every branch & commit
# PowerShell: $env:OMNI_REQUIRE_JIRA = "1"
# Bash/Zsh:   export OMNI_REQUIRE_JIRA=1
```

---

## 3. Git Branching & Worktree Discipline (Trunk-Based)

`main` is always deployable to GitHub Pages (`https://asaddev42.github.io/OmniSocial/`). Never commit directly to `main` for multi-file features or fixes.

### Starting Work (Single Checkout)
```bash
git fetch origin --prune
git switch --no-track -c feat/OMNI-123-short-slug origin/main
git push -u origin feat/OMNI-123-short-slug
```

### Parallel Work (Git Worktrees — Always Use `--no-track`)
```bash
git fetch origin --prune
git worktree add --no-track -b fix/OMNI-456-backup-restore ../fix-backup-restore origin/main
```

> Why `--no-track`? Without it, Git sets `origin/main` as the feature branch's upstream, risking accidental pushes directly to `main`. `scripts/git-policy-check.mjs --check-upstream` detects and warns on this automatically.

### Branch & Commit Decision Matrix (Conventional + Jira/Issue Traceability)

| Change Type | Branch Pattern | Conventional Commit (Recommended) | Gitmoji + Jira Alternative |
|---|---|---|---|
| Feature | `feat/OMNI-214-direct-publish` | `feat(scheduler): OMNI-214 wire direct publishers` | `✨ OMNI-214: wire direct publishers` |
| Bug Fix | `fix/OMNI-315-sites-rollback` | `fix(sites): OMNI-315 preserve array snapshots` | `🐛 OMNI-315: preserve array snapshots` |
| Hotfix | `hotfix/OMNI-411-auth-guard` | `fix(auth): OMNI-411 tighten role boundary` | `🐛 OMNI-411: tighten role boundary` |
| Refactor | `refactor/OMNI-522-sync-errors` | `refactor(sync): OMNI-522 localize server errors` | `♻️ OMNI-522: localize server errors` |
| Docs / Spec | `docs/OMNI-623-workflow-sop` | `docs(workflow): OMNI-623 document release SOP` | `📚 OMNI-623: document release SOP` |
| Tests | `test/OMNI-724-workflow-gates` | `test(workflow): OMNI-724 add regression tests` | `🧪 OMNI-724: add regression tests` |
| CI / Config | `ci/OMNI-811-windows-parity` | `ci(actions): OMNI-811 add windows parity job` | `🔧 OMNI-811: add windows parity job` |
| Release | `release/1.2.0` | `chore(release): prepare v1.2.0` | `🚀 OMNI-900: release v1.2.0` |

*Jira IDs (`OMNI-###`, `JIRA-###`) are supported everywhere and enforced whenever `OMNI_REQUIRE_JIRA=1` is set. Secret patterns (`sk_live_`, `ghp_`, `AKIA`, `BEGIN PRIVATE KEY`, etc.) are always blocked in branch names, commit messages, and staged diffs.*

---

## 4. Product & Spec-Driven Delivery Cadence

1. **Plan & Contract:** Review `.specify/memory/constitution.md`, `docs/product/FEEDBACK.md`, and `DESIGN-SYSTEM.md`. For behavior changes, add an OpenSpec delta under `openspec/changes/<change>/`.
2. **Scoped Implementation:** Change only files required by the task. Preserve locked surfaces: approved brand assets (`docs/product/APPROVED-BRAND.sha256`), Calendar interior, white-first `shadcn/ui` tokens, strict same-origin CSP, `index.html < 70,000` LF bytes, and Voice & Audio ON HOLD.
3. **Unified Gate:**
   - Fast pre-push check (~3s): `node scripts/workflow-gate.mjs --fast`
   - Full release check (backend + smoke + WhatsApp companion): `node scripts/workflow-gate.mjs --full`
4. **Pull Request & CI:** Open a PR against `main` using `.github/PULL_REQUEST_TEMPLATE.md`. Confirm all CI checks pass (`SQLite and app contracts`, `Windows parity`, `WhatsApp companion build, typecheck and tests`, `PR workflow hygiene`).
5. **Release & Rollback:**
   - Merging to `main` automatically triggers GitHub Pages (`pages-build-deployment`) for the static app (`https://asaddev42.github.io/OmniSocial/`) and website (`.../website/`).
   - Bump `sw.js` cache revision (`omnisocial-v41-rNNN`) whenever cached frontend assets change.
   - Backend & WhatsApp companion deployments are separate hosted rollouts (see `BACKEND.md` and `whatsapp-tool/docs/DEPLOY.md`).
   - Rollback: `git revert <merge-commit>` on a hotfix branch → verify `workflow-gate --full` → merge to `main`.

---

## 5. Safe Worktree & Stale Branch Cleanup

```bash
# 1. Remove erroneous origin/main upstream from any feature branch
git branch --unset-upstream <branch-name>

# 2. Prune deleted remote-tracking refs locally
git fetch origin --prune

# 3. Inspect worktrees before removing only clean, merged ones
git worktree list
git worktree remove <path-to-clean-merged-worktree>
git worktree prune
```

Enable **"Automatically delete head branches"** in GitHub repository settings so merged PR branches never accumulate.
