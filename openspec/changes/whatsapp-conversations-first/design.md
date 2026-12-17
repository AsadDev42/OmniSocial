## Context
Workspace access, local rehearsal and companion availability have independent status. The UI does not conflate them.

## Decisions
Keep the existing conversation mount first, flatten its outer panel, retain the normal sign-in and local state transitions. Put existing companion controls and documentation inside a native details disclosure. Owner setup guidance opens both disclosure levels before focusing the existing setup summary. Reuse existing server/error semantics.
