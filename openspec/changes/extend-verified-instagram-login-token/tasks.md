## 1. Token lifetime
- [x] Re-verify the exact professional and app-scoped IDs for the longer-lived credential.
- [x] Keep credentials and provider errors server-side and guard current manager authority and connection revision.
- [x] Cover expiry, short fallback, mismatched subject, stale reconnect and role revocation using provider fixtures.

## 2. Native login handoff
- [x] Route verified callbacks back to the exact same app Connections screen and preserve the original connection ID on reconnect.
