## Why
Workspace managers can create an address-bound invitation but currently have to compose the email from scratch.

## What Changes
- Offer one Share by email action on a current pending invitation.
- Confirm recipient and open a native email draft only after the user chooses it. Keep Copy invitation link.

## Capabilities
### New Capabilities
- `address-bound-invite-email-draft`: validated, unsent email handoff for a current invitation.

### Modified Capabilities
None.

## Impact
Frontend only. No provider, email sending, workspace mutation or existing invitation API contract change.
