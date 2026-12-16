## Decisions

- At request completion, read the static registered Express `route.path`, not the received URL, path, parameters, query or body. A route that never matched, or has no simple template string, uses `(no route)`; it cannot fall back to client-provided text.
- Preserve the existing server-generated request ID header, method, status and milliseconds. Log an unexpected server failure using the same ID and route label, never arbitrary error details.
- Forwarding servers and hosting services have separate logging rules. This change cannot inspect or scrub earlier logs. No browser components, UI review, or new dependency needed.
