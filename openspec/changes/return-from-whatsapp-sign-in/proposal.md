## Why
The WhatsApp sign-in button went to generic Settings. After login, the user had to find WhatsApp again.

## What Changes
Carry the WhatsApp destination through the existing Settings sign-in and return to the workspace conversation reader after authentication.

## Capabilities
### New Capabilities
- `whatsapp-sign-in`: Direct return from WhatsApp sign-in.

## Impact
One route handoff only. Existing shadcn/ui, auth, roles, workspace and provider boundaries stay unchanged.
