# Publishing receipt handoff on Node 22.13

Scope — Synthetic delivery fixture only. Production publishing, storage, API behavior and the Windows Meta Inbox tests stay unchanged.

## Reproduction

At bdbc796, Node 22.13.0 failed all nine cases in `backend/test/delivery-positive-receipt.test.js`. The injected transport compared an unavailable SQLite property to false. The scheduler handled the resulting assertion like a provider failure, so the fixture never captured the receipt. The missing id was a secondary symptom.

## Check at the transport boundary

An empty SQLite transaction on the same connection requires the scheduler transaction to have ended. SQLite rejects nested BEGIN before running the probe's ROLLBACK. The following read still requires the persisted queue record and revision hash. A missing record now produces a direct assertion. The synthetic provider never sends a real post.

## Evidence

- Node 22.13.0 and 24.22.3 each passed 13 cases with `cd backend && node --test test/delivery-*.test.js test/carousel-delivery-gate.test.js test/scheduler-mode.test.js`.
- Both runtimes rejected the empty probe inside an open transaction. Rolling back the original transaction still worked.
- On Node 22.13.0, `npm run smoke:carousel-release --prefix backend` passed restart and restore.
- The first local full run passed 827/828. An ignored WhatsApp dist file predating the CSP change failed the frontend check. A separate Vite build in temporary storage contained the required CSP. No generated assets belong in this patch.
- On 314f4d6 with this patch in a clean temporary checkout, Node 22.13.0 passed all 828 tests via `npm test --prefix backend`. The frontend regression was also run separately with the freshly built dist and passed.
