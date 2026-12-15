## Why
A filled Analytics page exposed a header wider than a 320px viewport; choosing an account repaints the focused selector. Record capture, data scope, Calendar and the established theme must not change.

## What Changes
Let the narrow header tracks shrink and keep focus on the active account selector through analytics repaint. Restore browser coverage for explicit local planner entry.

## Capabilities
- New: `analytics-navigation`

## Impact
Shell styles, Analytics interaction, offline cache and browser tests only. No API, storage, provider, theme token or Calendar change.
