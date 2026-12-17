## Why
The posts CSV accepted a named handle as a Personal draft, but the preview did not tell the user that the named account was not available for that row's platform. Only the reopened Composer showed the missing destination.

## What changes
Show a per-row warning and confirmation count for named accounts not available in Compose on the exact platform. Keep blank account warnings separate. Leave the imported platform, handle, content, dates and draft state alone.

## Capabilities
- **New:** `post-csv-account-scope` for exact-platform diagnostics on posts CSV review.

## Impact
Browser-only posts CSV review and shared account options with Compose. No account creation, scheduling, remote import, provider traffic or Team changes.
