## Why

A useful API access log does not need exact URLs or unexpected error contents. API routes can carry private values. Logging the registered route shows which operation was handled without recording the owner's data.

## What Changes

- Log the server-registered route template, or a fixed fallback if the request has not reached a route.
- Log a fixed marker for an unexpected error with the corresponding request ID. Do not log the raw Error object.
- Preserve the HTTP reply, request ID header, method, HTTP status, timing, and quiet access-log setting.

## Capabilities

### New Capabilities
- `private-request-observability`: Diagnostic metadata without request details.

## Impact

Express API request logging and the generic error handler only. No route authorization, interfaces, data model, schema, frontend, deployment, or provider changes.
