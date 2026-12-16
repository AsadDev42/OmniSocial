# Keep API Request Logs Private Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans to follow the tasks in order.

**Goal:** Preserve operational API diagnostics without placing received routes or detailed errors in standard logs.

**Architecture:** Move the access and unexpected-error log format into one Express-local helper. The access logger reads the registered route at response finish, with a fixed fallback and no original URL lookup. The generic handler reports the fixed 500 label with the same request ID.

**Spec:** [Keep request logs private](../../../openspec/changes/keep-request-logs-private/proposal.md).

- [x] Use Express route registration and the existing request-ID/header contract to implement `backend/src/request-log.js`.
- [x] Wire that helper at the existing access middleware and unexpected-500 sites, preserving order and outputs to HTTP clients.
- [x] Verify the registered route/static status, timing and request ID, early fallback, quiet setting and error label in `backend/test/request-log.test.js` with ordinary values. No actual review token or production log belongs to a fixture.
- [x] Note the remaining proxy and historical-log boundary in the operator guide and attach only defensive validation evidence.
