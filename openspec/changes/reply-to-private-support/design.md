# Private support design

## Installation and data ownership

Use `OMNI_SUPPORT_OPERATOR_IDS` with comma-separated existing OmniSocial user IDs (up to 32). Use a dedicated installation support account; find and verify its numeric ID in the installation before adding it. Remove the setting and restart to disable the inbox. Empty or malformed configuration disables support. IDs that did not exist when the backend started are ignored until an intentional restart, and deleted IDs cannot be reused. Treat the SQLite installation paired with this configuration as the authority; reverify identities before switching databases. This access covers reports across this installation, excluding the operator's own reports from the operator inbox. A normal workspace role never grants it.

The additive v40 migration retains original text, timestamp and `recorded` status. Thread state begins `open` at revision 0; each exact action adds one ordered event and increments revision inside one transaction. Deleting the requester deletes the thread; deleting an operator keeps the historical reply without its operator account link. No operator account IDs or addresses are returned.

## API

| Viewer | Read records | Change thread |
| --- | --- | --- |
| Requester | `GET /api/support/tickets`, `GET /api/support/tickets/:reference` | `POST /api/support/tickets/:reference/replies`, `POST /api/support/tickets/:reference/reopen` |
| Installation operator | `GET /api/support/staff/tickets`, `GET /api/support/staff/tickets/:reference` | `POST /api/support/staff/tickets/:reference/replies`, `POST /api/support/staff/tickets/:reference/close` |

The staff list returns up to 100 rows with `next_offset` or null; use `?offset=<next_offset>` to read another page. List responses exclude report and reply text; a detail response returns the original report and private thread with role labels only. All mutations require a rendered `revision` and UUID `Idempotency-Key`; replies also require literal `message`. An exact retry returns the already recorded event and up-to-date ticket. Stale revision, wrong state or reused key with different intent returns HTTP 409. Send/close disabled when operator unavailable; existing requester history stays readable. No separate bookkeeping is written to the synced client store, and response flags never imply out-of-app notifications.

## Unsaved text at exit

Use the shared Cancel-first dialog for Help and support Close and Escape. Keep drafts in the current dialog only. An in-flight save keeps its receipt visible. Session invalidation closes Help and support and only its own pending discard prompt; it never asks the next browser user about the earlier user’s text.

The detail response already returns the current Support capabilities. Gate record actions on that result without hiding the owner’s private report form or existing history. Handle operator loss separately from revision conflicts. In that case keep any entered follow-up copyable, not recorded, until the person explicitly discards it.
