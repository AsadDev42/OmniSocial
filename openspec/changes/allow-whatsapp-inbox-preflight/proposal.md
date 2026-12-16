## Why
The independently hosted browser app cannot reach the existing authenticated assignment, takeover, or reply endpoints on an allowed origin. Their OPTIONS routes are missing from the API's method allowlist, so the browser blocks the request before authentication.

## What Changes
- Register exact POST preflight paths for the three already implemented WhatsApp conversation actions.
- Keep the current origin and header allowlists, and leave application authorization, role enforcement, validation and provider behavior unchanged.
- Test real loopback HTTP OPTIONS for an allowed origin, a denied origin, a wrong method, invalid scope and unsupported headers. Do not submit an action or call the companion.
