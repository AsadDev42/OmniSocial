## Context

The Calendar day handoff already stores the exact date and workspace filter in the Queue history entry. On a narrow Month view, a populated date opens that exact Queue entry rather than putting two controls in a tiny cell.

## Goals / Non-Goals

- The existing Queue action uses the visible, current day scope without learning a different Calendar layout.
- Cancel, browser Back, role changes, and an unavailable scope must not switch or mutate a draft.
- The transition cannot assign another workspace's post, change its time/approval state, or publish.
- Unfiltered Queue and desktop Calendar keep their normal entry paths.

## Decisions

Use the existing Queue history entry and in-memory filter, not a new storage key, a URL parameter, or the first result row. A single shared Calendar-day function retains its existing date/time handling. Recheck the scope and current edit after any confirmation. When an existing draft has a different workspace, name that workspace in the prompt; use its date only after consent and do not transfer its data. For a fresh draft use an explicitly selected, writable team; without an explicit workspace there is no inference from results.

Keep the existing New post button visible once, with its current focus styles and contextual accessible description. UI/UX Pro Max's predictable Back, keyboard navigation and confirmation guidance fits the existing app rules; it does not require new styling.
