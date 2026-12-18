## Context
The existing app has a local-planning opt-in, a Compose action and signed-in setup. The first task should reuse them.

## Decisions
Use the existing local entry action only when the Dashboard entry is active and no backend session exists. Reuse storage consent and new-post route; keep sign-in and deep links intact. Show two plain rows within the approved system.

## Risks / Trade-offs
If storage is denied, remain on entry and do not open a local draft. Re-evaluate the actual route and auth on click rather than relying on what the label said. Never mark an unconnected social account as connected.
