## Why

Workspace dropdowns inherit different platform arrows and toolbar padding. The arrow can feel attached to the border, and longer labels need clear space before it. Fix the shared primitive first so every workflow benefits from one rule.

## What Changes

- Set the same 12px end inset and reserve space for the value across in-app single-select controls.
- Preserve native keyboard, touch, and assistive-technology behavior; keep the system's own arrow in forced colors.
- Add a browser regression across in-app routes, widths, and themes, including generated dropdowns.

## Capabilities

### New Capabilities
- `workspace-controls`: Shared design and interaction contract for in-app form controls.

### Modified Capabilities

## Impact

Workspace CSS and browser regression only. Marketing styles, logo, routes, inputs/values, provider calls, APIs, database and stored records remain unchanged.
