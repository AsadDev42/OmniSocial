# Stage 15: Outreach REST date contract

Baseline: PR #96 (`7e6944a`), with no backend change in the following Library/Bio candidate. Independently exercised ordinary use: authenticate to disposable Express/SQLite, create a Personal Outreach record, retry, update, sign in again, and read the exact row back from REST and Personal Sync. This is not the Stage 12 two-tab browser workflow.

| Check | Baseline result | Corrected result |
|---|---|---|
| Create and exact idempotent retry | 201 then 200 with the same record | Same |
| Correct only the first message date | 400 against the server's stored copy | Same ID, first-message date and its mirrors updated; sender and note unchanged |
| Set Follow-up without supplying a date | 200, but recorded on the initial message date | New event is recorded on the current Karachi date, with the linked history entry |
| Correct only the existing follow-up date | 400 against the server's stored copy | Active date and its history entry updated; first-message and other events unchanged |
| Return to an earlier recorded status | Not relied on for the baseline verdict | Reuses its previously recorded date |
| Conflicting, future, or out-of-order dates | Rejected | Rejected; identical data and sync revision |
| A brand opts out | Remains closed on an attempted reopen | Same |

The completed fix is scoped to `PUT /api/outreach/:id`. An omitted history preserves other stored events; a supplied complete history keeps its existing replacement semantics. The date aliases are reconciled before normal chronology validation. No migration, default on create, browser UI, hosting, or delivery change.

Verification: 5 focused Node 24 loopback tests passed; 97/97 including the adjacent backend checks with direct local connections. The existing IPv6 fixture needed the environment proxy bypassed to reach its local test server. Strict OpenSpec validation passed. No production data, real email or social provider account was used. The checked REST action is a local manual record, not a message send.
