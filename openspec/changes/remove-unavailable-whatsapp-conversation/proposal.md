## Why
A WhatsApp conversation confirmed unavailable by its exact workspace read remained in the list and its unread count persisted.

## What Changes
Remove only the unavailable conversation from the visible list and counters, while retaining unsaved reply and note text for copying.

## Capabilities
### New Capabilities
- `unavailable-conversation`: Keep the local inbox list accurate after an exact 404.

## Impact
Existing scope and authorization apply. No server deletion, provider write, persistence change or design system change.
