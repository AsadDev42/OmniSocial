## Context
The shell is shared by every route. Sticky headers and the mobile bottom navigation can obscure an otherwise correctly rendered action.

## Decisions
Keep keyboard and touch utilities and use the existing compact OmniSocial mark, with a one-row layout on phones. Use visible-focus hit testing and bounded popup geometry. Scroll only the focused control into the safe area and keep navigation semantics. Use the real menu and button in tests; no route-only passes.

## Risks / Trade-offs
Small displays need every touch affordance; use the accessible search name if the visual label cannot fit. Verify Light/Dark, menu close and restore, actual downloads and adjacent workspace routes. No provider states are implied by local test passes.
