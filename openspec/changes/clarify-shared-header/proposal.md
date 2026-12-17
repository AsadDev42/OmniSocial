## Why
The shared app header stacks at 843px and trims readable search text. At 1025px its action group can overlap search. The four permanent utility boxes compete with search.

## What Changes
- Reserve utility space and keep search centered in the app content area when there is room for a single header row.
- Use quiet utility chrome, and retain visible hover, focus, open states, notifications and phone-sized targets.
- Allow a shorter visible Search label only where the full label would not fit; keep the full accessible name.
- Keep the open profile menu and focused action stable during a sync or theme refresh.
- Preserve all current dialogs, profile access, logo, navigation, Calendar and keyboard shortcuts.

## Impact
Shared header CSS and profile popover focus handling. No changes to actions, storage, requests or permissions.
