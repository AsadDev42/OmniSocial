# Live acceptance: WhatsApp, publishing and analytics

This checklist is part of the [19 build/redesign chunks](CHUNK-ACCEPTANCE-2026-12-18.md) and does not mark them complete. Static Pages and synthetic checks are not provider acceptance. No real customer data is required.

| Order | Live check | Evidence to record | Current disposition |
| --- | --- | --- | --- |
| 1 | Open the exact HTTPS staging/backend build from a clean browser; sign in as owner and separate test member. Confirm isolated workspace, secrets server-side, persistent SQLite volume and worker disabled until the publish rehearsal. | Build SHA, redacted health result, cross-role check, restart and rollback results. | Docker/persistence rehearsal passed CI; no authorized HTTPS test deployment verified. |
| 2 | Verify the intended WhatsApp Business number belongs to the same workspace binding; confirm companion health and capability separately. | Redacted account identity, workspace match, connected and denied paths. | Synthetic only; requires approved test number and bound staging service. |
| 3 | Receive one approved inbound WhatsApp test message, open its exact conversation, refresh/reopen, and confirm unread, assignment and role boundaries. | Source receipt ID and timestamp, exact thread readback, wrong workspace denied. | Synthetic browser/API only. |
| 4 | With approval for the exact test recipient, reply once through the proper window/template; check real provider receipt, failed attempt behavior, and human takeover/opt-out. | Receipt/status, duplicate prevention, no send during simulated rules. | Not tested live; scoped send authorization required. |
| 5 | Connect one approved test publishing profile; approve one test post at a known timezone; run the staging worker and read back its resulting provider post. | Exact account/post ID, resulting timestamp, retry/held test, no accidental second send. | Local scheduler and handoff coverage only; requires hosted worker and named test destination. |
| 6 | Use an authorized read-only source and select the exact analytics account and date range. Compare the same metrics against the provider and the exported report. | Source/date/definition, account match, export and empty/missing metric behavior. | Local workspace reader, export and fixtures only. |
| 7 | Work through the 19-row register in order and close a row only after all its criteria are present. Then run independent product QA and launch verification separately. | Browser/role/provider evidence per row; exact SHA and remaining exceptions. | In progress. No blanket launch acceptance. |

Open with signed-out and wrong-account cases as well. Never send from a real brand account, spend money, or enable a production worker with an existing queue to get a green check. A Pages response proves only the front end is deployed.

## Dec 18 preflight update

- The historical Render address documented in the repo returned **HTTP 503, Service Suspended** at `/api/health`. It is not a working test backend. No other authorized HTTPS backend was established by this run.
- WhatsApp: four signed-in browser journeys through two real localhost services passed for owner, editor and viewer. They use a synthetic inbound event; no real incoming message or provider reply was tested.
- Publishing: three widths passed manual/synced delivery handoff and exact recorded delivery; no external publication.
- Analytics: six browser scenarios passed account selection, date range, late responses and retry; no external metrics were fetched.
- Next gate: configure or identify a working HTTPS test backend with an isolated persistent database. Only then enroll an approved test number and publishing account, and use an authorized read-only Analytics source.
