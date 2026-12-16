# Resume the requested screen after workspace setup

16 Dec 2026 · Baseline 7d52c71 · Local verification only

## Before and after
In a new browser, selecting workspace access from Queue at 320px, Inbox at 390px or Compose at 1440px, then refreshing Settings and creating a real loopback account, left the user in Settings in **3/3** cases. At 320×880 the local action began at y=846 underneath the fixed navigation. A successful channel check offered Overview rather than the requested job.

The entry screen now presents both paths before the setup guide. At 320×880 the local action begins at y=448. A setup-only Settings view names the destination, keeps server trust confirmation and offers Back to options. Connections shows the next action rather than filters for an empty directory. Only a current, successful workspace lookup with a confirmed channel offers Continue. Pending and failed reads, local marks and personal planning do not confer channel access. WhatsApp has its own sign-in and permission path. Ordinary Settings and account-specific Connections remain independent.

## Reproduce
Run `CHROMIUM_PATH=/path/to/chromium python3 scripts/qa_workspace_entry.py` with the backend dependencies, Python Playwright and Node 24. This launches the real Express app bound to IPv4 loopback with a temporary SQLite database, no scheduler, synthetic identities and no provider credentials. Only registration and login writes are permitted. The pending and connected channel records are deliberate database fixtures; they test UI transitions, not OAuth or delivery. The test blocks service workers and excludes only Playwright's service-worker access warning for the sandboxed preview frames.

| Scope | Result |
|---|---|
| 320 Queue, 390 Inbox, 1440 Compose | Passed all three journeys: visible choices, local storage failure/retry, cancel and password clearing, local reload, real account registration after reload, pending → confirmed row → exact return, interrupted lookup on Back → retry, ordinary Settings and sign-in directly to WhatsApp with no connected channel. |
| Adjacent journeys | Passed qa_accounts_connection_details, qa_revamp_journey, qa_first_run_account_isolation, qa_manual_inbox and qa_queue_history locally. Approved identity matched 13 assets, 15 pages and 2 manifests. |
| Scope left open | Real hosted sign-in, OAuth, Meta access, provider publication, WhatsApp delivery, email, live analytics, non-Chromium and full product parity are not certified by this change. |

The destination is an allowlisted section name in this tab's history, not a copied URL or personal information. No database migration or new API. Course of work: [plan](../superpowers/plans/2026-12-16-resume-workspace-entry.md) and [OpenSpec](../../openspec/changes/resume-workspace-entry/proposal.md). Re-test the exact deployed release separately.
