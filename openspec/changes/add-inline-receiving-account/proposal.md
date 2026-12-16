## Why

A new operator can type a full inbox message but cannot choose a receiving account yet. Following the existing account link leaves the work, re-asks the selected platform and offers no in-app return.

## What Changes

- Add the receiving account within Manual inbox capture, fixed to the selected platform.
- Resume the same message and select the saved local account. Preserve typed values, draft scope and selected destination on failure or cancellation.
- Validate the exact platform and handle again right before saving. Do not overwrite another tab's accounts or carry a prompt into a new workspace or capture.
- No provider activity, delivery, schema, API, Calendar, brand asset or token changes.

## Capabilities

### New Capabilities
- `manual-inbox`: Add a local receiving account within the message capture workflow.

## Impact

Manual inbox capture controls and the existing browser-local account prompt, plus local browser regression coverage.
