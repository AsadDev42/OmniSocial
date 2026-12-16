## Context
Connections is where platform access is verified; Team is the sole home for managing membership. The link is bound to the named email and current workspace. A visitor with a pending incoming invitation gets the existing separate join flow.

## Decisions
Store only a known section key on the exact Team history entry. Carry no invitation token or workspace identity there. Use the loaded workspace name in the form and route a requested return through normal access checks. A different workspace selection must not re-use the original channel's status. Use existing text and controls, a named heading, visible outline and scroll offsets; respect reduced motion. Focus the single already-rendered row action after a successful scoped invitation write.

## Non-goals
No new invite form, additional copy button, email sender, automatic selection of a workspace, changes to team roles or credentials, changes to Accounts or Calendar, or branded asset edits.
