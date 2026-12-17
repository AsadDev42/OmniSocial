## Why
Compose says a saved file will disappear, then says it was not restored even when the same browser recovers the exact original.

## What changes
- Show a check while resolving local draft attachments.
- Keep original availability distinct from saved preview and caption status.
- Keep the existing recovery controls if both the attachment and its saved preview are unavailable.

## Impact
Compose UI and browser QA only. No schema change, device-portable backup, provider transport, or hosted behavior is added.
