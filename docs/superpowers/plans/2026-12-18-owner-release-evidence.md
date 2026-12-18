# Owner workflow: release evidence and Git secret guard

## Lock before implementation

- Journey: contributor opens the owner playbook → locks plan, current route and screen references → builds one chunk → records product/security evidence → submits or pushes → GitHub checks changed lines → reports done, remaining and blocked.
- Navigation and screen list: the existing [owner blueprint](../../product/OWNER-FLOW-BLUEPRINT.md) and [action inventory](../../product/ACTION-INVENTORY.md) remain canonical. No new or changed product routes, buttons or screens.
- Design: preserve the approved logo and [shadcn/ui system](../../../DESIGN-SYSTEM.md). UI/UX Pro Max remains a spacing/layout review only; no visual changes in this chunk.
- Architecture: no runtime, provider, API, permissions, storage or dependency changes. GitHub checks perform read-only inspection without provider credentials.

## One chunk

1. Document the exact evidence needed per chunk, and put it in the PR template.
2. Reuse the repository's existing credential patterns in a committed-range check for PR and main pushes. Only added lines are checked. Report credential categories, not the matching values. Bad/missing commit IDs fail closed; a first push scans the added tree.
3. Prove clean changes pass, credential-shaped synthetic changes fail without echoing values, unchanged and removed lines do not trigger, multi-commit additions are checked even if removed later, and missing refs fail. Run the strict workflow gate and check links.
4. Record repository checks separately from hosted/provider B2B verification. No live sends, spend or hosting changes.

## Chunk evidence

- Done: updated owner playbook, handbook and PR template; added a read-only GitHub Actions job that runs both on PRs and direct main pushes.
- Local verification: committed-range regression passed with 15 assertions over clean, added, unchanged, removed, transient and invalid inputs. Strict workflow gate passed 7/7 (295 OpenSpec validations and 13 frozen brand assets); changed Markdown links resolved and CI YAML parsed with read-only permissions.
- Defensive review: inspected the diff and fork/push ref handling, no raw match output, no provider credentials, no new dependencies, no runtime/auth changes. Credential recognition is limited to existing patterns. This is not hosted security acceptance or GitHub preventive push protection.
- Remaining: use the evidence template for the next product chunk. Full product QA and live provider/hosted checks retain their existing status. No browser or provider flow changed or was rerun in this chunk.
