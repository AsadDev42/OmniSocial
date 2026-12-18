## Context
The existing reader already implements reply, authorization and polling. UI state must not replace them.

## Goals / Non-Goals
Make primary reading and replying easy. No new component system, messaging capabilities, automation activation, persistence or API changes.

## Decisions
Use one responsive reader, grouped secondary controls, and CSS with existing semantic tokens. Back returns to the list without discarding or refetching the current thread. A confirmation snapshot is invalidated when the reader or workspace changes.

## Risks / Trade-offs
Focus must not land in a hidden pane; desktop must not show a mobile-only control. Closing the actual provider reader still clears it, as previously. Verify two-device sync and workspace-isolation regressions independently.
