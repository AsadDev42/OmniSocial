# Load Media Studio when requested

## Why
The connected Overview and Composer download private Media Studio inventory and storage settings on every reload even when neither the Library nor its picker is open. Startup should prioritize the screen in use.

## Scope
Keep server storage capabilities and inventory reads in Library and the explicit Composer picker. A closed screen must not fetch either. Keep authenticated notification and announcement behavior, shared Workspaces, app navigation and server limits unchanged.
