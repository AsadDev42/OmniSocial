## Why

A failed reply can arrive in a verified receipt, but the Inbox shows it as unconfirmed. Checking a confirmed reply currently reloads the entire thread, including drafts and older history.

## What Changes

- Distinguish confirmed failure, test-only, accepted/queued, delivered/read and unconfirmed outcomes in the active workspace thread.
- Keep text for failure, dry runs and uncertainty. Preserve text typed after submission and use non-destructive history refresh.
- Ignore late outcomes from another session, workspace or thread.

## Impact

- Affected specs: whatsapp-inbox
- Uses existing proxy response and delivery/permission guards. No provider connection, new outbound action, storage migration or automation changes.
