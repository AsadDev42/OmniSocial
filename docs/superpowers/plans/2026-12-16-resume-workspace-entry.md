# First-run destination implementation plan

**Goal:** A new visitor should see both Personal and workspace paths immediately, make an informed choice, and reach their original screen without guessing after sign-in. No social password or automatic connection.

**Architecture:** Extend the existing allowlisted hash router with an entry-specific history value. Keep setup context to a section key; never write credentials, invite codes, drafts, account or cross-workspace data. Keep account-specific Connections independent.

**Tech stack:** Existing HTML, CSS tokens, browser history, vanilla JS; Chromium/Playwright plus the real loopback Express/SQLite app for sign-up, with only isolated synthetic data.

**Spec:** [Resume workspace entry](../../../openspec/changes/resume-workspace-entry/specs/workspace-entry/spec.md).

**Global constraints:** Keep brand hashes, Calendar, role checks, provider approval, one sign-in form, all other app controls and existing local data unchanged. No external messaging, OAuth or production calls.

## Review focus
- Browser refresh and history: Queue or Inbox → Settings → reload → registration → Connections must retain the requested destination.
- Signed-out without a server: return from Settings to the original choice; choosing Personal must not say connected or silently accept a failed storage write.
- Reopened setup after a failed connection fetch: loading, failed or pending states never offer a verified return.
- Other intents: invitations take priority. WhatsApp uses its own authenticated access, not a publishing account.
- Ordinary Settings, direct Connections and scoped Accounts links must not inherit setup state.

## Tasks
1. Reproduce against the baseline via the real first-run controls. Write a regression in scripts/qa_workspace_entry.py with an isolated test database, fresh contexts, denied external requests and branch-specific assertions.
2. Replace the mandatory-looking numbered list in index.html and workspace.css with the two paths and a destination-first title. Apply UI/UX Pro Max touch and clear next-action guidance within existing design tokens.
3. In app.js let only the selected entry carry a validated route name. Offer a back-to-choice path at sign-in. Show the original destination and one next action at Connections; unlock return only after current workspace confirmation. Maintain existing permission checks.
4. Re-run at 320, 390 and 1440 CSS px with reload, keyboard, touch, no writes or sends outside auth. Recheck Accounts, Inbox, first draft and brand protection. Record unverified doors in docs/product/QA-WORKSPACE-ENTRY.md.
