## Context

Workspace metadata already has active members and server-side roles. Today the Inbox stores only free text and collects names from local storage.

## Goals / Non-Goals

- Use server-scoped active member IDs without exposing contact emails in the Inbox.
- Keep old labels readable. Never guess a legacy member match.
- No WhatsApp provider or automation changes.

## Decisions

- Reuse existing workspace membership data. Store the stable membership ID next to the last display label. Keep old text-only rows readable.
- Without a verified directory, show assignment unavailable and a retry. Do not substitute browser profiles.
- Resolve the member against the current workspace at the time of write. Recheck current workspace/thread/session before presenting any response.
- A removed or no-longer-eligible member cannot receive a new assignment. If a previously assigned person becomes ineligible, display the saved label with a clear inactive state rather than implying active ownership.

## Risks / Trade-offs

Duplicate display names need disambiguation without leaking email addresses. Rollback must leave text labels readable. Live Meta verification is separate.
