# Contributing to OmniSocial

Read [`.specify/memory/constitution.md`](.specify/memory/constitution.md) and [`docs/WORKFLOW.md`](docs/WORKFLOW.md) before opening a pull request.

## Quick Start

1. **Branch safely from latest `origin/main`:**
   ```bash
   git fetch origin --prune
   git switch --no-track -c feat/OMNI-123-your-change origin/main
   ```
2. **Activate local Git policy & pre-push hooks:**
   ```bash
   node scripts/setup-hooks.mjs
   ```
3. **Run the unified verification gate before pushing:**
   ```bash
   node scripts/workflow-gate.mjs --fast   # Fast check (~3s)
   node scripts/workflow-gate.mjs --full   # Full backend, smoke & WhatsApp companion check
   ```
4. **Open a Pull Request** filling in `.github/PULL_REQUEST_TEMPLATE.md` with traceability, unchanged surfaces, rollback plan, and Two-Layer QA evidence.

## Non-Negotiable Repository Rules

- **Strict CSP & Zero CDN:** `script-src 'self'`, `style-src 'self'`, zero inline `style=` or `on*=`, zero third-party CDNs.
- **Byte Budget:** `index.html` must remain `< 70,000` LF bytes.
- **Frozen Brand Identity:** Never alter assets hashed in `docs/product/APPROVED-BRAND.sha256` (`python scripts/qa_approved_identity.py` must pass).
- **Local-First Honesty:** Never claim `Ready` means `Published`, never fake provider connections, and never store secrets or API keys in Git or browser backups.
- **Calendar Protection:** Keep existing Calendar grids, date pickers, drag-to-move conflict guards, and mobile date-to-Queue flows intact.
