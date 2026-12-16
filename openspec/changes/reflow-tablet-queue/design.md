## Context
The phone view wraps controls. The tablet view includes a sidebar, but still reserves an unshrinkable command strip beside each caption.

## Goals / Non-Goals
Keep each existing command and the original reading order. No Calendar, Overview, desktop navigation or backend redesign.

## Decisions
Use normal flex wrapping and the approved touch sizing tokens. Do not clip overflow or hide controls. Check a real menu and draft edit, not just the container width.

## Risks / Trade-offs
Expanded rows can increase vertical scrolling. Keep actions in the natural row when space permits. Rollback only requires reverting CSS.
