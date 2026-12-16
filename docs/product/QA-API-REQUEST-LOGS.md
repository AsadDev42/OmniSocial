# Stage 16: Private API diagnostics

Source review baseline: PR #98 (`e3e12c7`), including inspection of the Stage 15 API candidate. The reviewed access logger used the incoming path even when part of that route was private. The generic failure handler wrote raw error objects. This review did not inspect or generate logs containing private values.

The access logger now uses only the server-registered route template, with a fixed fallback before routing. Logs retain the generated request ID, method, status and duration. Unexpected failures report a fixed message with the same request ID and route label, while the existing API response stays the same. The quiet access-log setting is unchanged.

Verification: 4/4 ordinary Node 24 unit checks passed with synthetic response events and static route templates. They covered access format and request IDs, no-route/early handling, quiet behavior, and the fixed error diagnostic. The fixtures disallow reading raw request fields and do not send requests or use real tokens. JavaScript syntax, the patch diff and strict OpenSpec validation passed.

This change is limited to OmniSocial's general Express access/error logs. It does not certify other backend security controls, modify older entries, inspect hosted logging, or change reverse proxies or provider settings. [See the operator log boundary](../../BACKEND.md#api-request-logs).
