## Context
The queue and figures already use the loaded workspace records. Preserve existing action handlers and brand.

## Goals / Non-Goals
- Show actionable panels first; keep reading and keyboard order identical.
- No backend contracts, new data, public site, navigation or other layout changes.

## Decisions
Use content-width container queries for two columns, a full-width rollup, and shared tokens. Collapse before the panels get cramped; preserve all queue, analytics and outreach actions. Use one follow-up destination. Leave role enforcement where it is.

## Risks / Trade-offs
Long captions and zoom may expand cards. Keep intrinsic heights and permit wrapping; test multiple widths and long records.
