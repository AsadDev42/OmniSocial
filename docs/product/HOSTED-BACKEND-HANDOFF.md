# OmniSocial hosted backend handoff

**Newer decision, 2026-12-24:** the owner asked to put the server online. The steps are in [SERVER-ONLINE.md](../SERVER-ONLINE.md).

**Owner decision, 2026-12-18:** keep the deployable backend in Git, independent of any hosting vendor. Do not provision a service, connect accounts, or start a worker for this handoff. Deferred checks are listed below, not counted as passes. A future assistant should start here and continue from the checked-in code.

## What is in Git

| File | What it preserves |
| --- | --- |
| [backend](../../backend/) | Express/Node API, npm lockfile, scheduler, MCP, integration code and tests. The [database migrations](../../backend/src/db.js) recreate the SQLite schema, including v42 and [two-person Team approval](REQUIRED-TEAM-APPROVAL-GAP.md). |
| [Dockerfile](../../Dockerfile) and [Compose](../../docker-compose.yml) | Portable single-instance container, persistent /data mount, and health check. GitHub Pages is a separate static frontend, not an API deployment. |
| [Environment template](../../backend/.env.example) and [runbook](../../BACKEND.md) | Settings and blank placeholders; local start, HTTPS staging, persistence, backup/restore, and same-origin UI. |
| [Snapshot utility](../../backend/scripts/snapshot-sqlite.cjs) and [Docker rehearsal](../../scripts/qa_docker_volume_release.sh) | Consistent database snapshot, disposable restart/restore test, and evidence without a customer database. |
| [WhatsApp Companion](../../whatsapp-tool/) | Separate companion source and its own Docker setup. The main API does not replace that service or its storage. |

The handoff starts from backend commit [edafe236](https://github.com/AsadDev42/OmniSocial/commit/edafe2366cba89f7bb449d7f2690db2c3cb53286). Save the **table definitions and migrations** in Git, not the private table rows. If copying an existing installation later, use a consistent snapshot, transfer it privately to encrypted storage, and migrate a copy first. Keep database files, sidecars, snapshots, private media, actual environment files, tokens and encryption keys **outside Git and the public web root**. Preserve the original encryption key privately if retaining encrypted provider connections; generating a new one is for fresh installs, not a substitute for the old one.

## Choose a host when ready

- **Existing VPS, Google Compute Engine VM, or another Docker host with reliable local persistent storage:** closest fit. Run one application instance with a writable filesystem for /data. Keep SQLite, WAL sidecars, private media and any file-backed state under persistent storage, as configured in the [deployment runbook](../../BACKEND.md#team-carousel-release-checklist). Use separate private backups.
- **Render:** Docker is supported. A free web service does not retain the local SQLite data across restarts or redeploys. Use an existing durable host if staying free is required. [Render persistent disks](https://render.com/docs/disks) · [free service limitations](https://render.com/docs/free)
- **Cloud Run:** an image can start as a container, but the default writable filesystem is in memory. Don't place live OmniSocial SQLite or private media there, or assume mounting remote storage makes SQLite WAL safe. Use a VM with persistent storage for the existing architecture, or plan a separate persistence and worker redesign. [Cloud Run container contract](https://docs.cloud.google.com/run/docs/container-contract)
- **Vercel:** usable for the static frontend. Express runs as a function with scratch storage, not as this persistent SQLite and in-process scheduler service. Keep the API on a suitable external host. [Express on Vercel](https://vercel.com/docs/frameworks/backend/express) · [runtime filesystem](https://vercel.com/docs/functions/runtimes)

For a first rehearsal, follow the [Docker procedure](../../BACKEND.md), use a **new volume and local-only bind**, and explicitly set `OMNI_SCHEDULER_MODE=off` and `ALLOW_REGISTRATION=0`. The general container defaults are not staging safeguards. When ready for hosted staging, provision HTTPS, set the exact allowed frontend origin, and put JWT and token encryption keys in the host's secret controls. Leave provider tokens unset until the target checks are authorized. Confirm `/health` reports the database available and scheduler off. For hosted UI and approval changes, update API and worker processes to the same build before enabling the policy. Never reconnect a populated production queue just to pass a smoke test.

## Evidence at handoff

[Backend CI at edafe236](https://github.com/AsadDev42/OmniSocial/actions/runs/50338034570) passed the Linux builds on Node 22.13 and 24, the synthetic restart/restore rehearsal, the actual Docker image and persistent-volume restore on Node 24, and WhatsApp Companion build/tests. That is container evidence, not hosted acceptance.

The [Windows Node 24 job](https://github.com/AsadDev42/OmniSocial/actions/runs/50338034570/job/155282888358) did not pass. The MCP validation fixture timed out waiting for its first reply, and the combined legacy SQLite migration/GDPR/WhatsApp bridge fixture exceeded its 20-second deadline. The Windows Carousel smoke was skipped after the test job failed. The subsequent test-only repair runs the same Windows suite serially, waits for the MCP subprocess to exit and checks all 16 replies in order, and isolates historical SQLite migration from the bridge and export checks. No assertion was removed and no server behavior changed. See the [Windows verification record](QA-WINDOWS-BACKEND-REHEARSAL.md) for the new run result. A Linux or Docker result alone does not close Windows parity.

## Deferred verification and how to resume

| Open check | Resume with |
| --- | --- |
| Hosted HTTPS deployment, restart/restore and rollback | A selected host and disposable persistent data. Test clean signup/roles, then verify an independent snapshot can restore before any production migration. |
| Two-person approval on a hosted workspace | Owner enables the policy in a clean workspace. Two test reviewers approve the exact revision; check edit/reopen, permissions and delivery hold before an older worker can process anything. |
| WhatsApp, publishing and analytics | Follow the [live acceptance checklist](LIVE-ACCEPTANCE-CHECKLIST.md): approved test number and recipient, one authorized test publishing destination, and one authorized read-only analytics source. Keep real customer data and sends out of staging. |
| Hosted team invitations and email, Support notifications and separate hosted MCP/public API acceptance | Provision the relevant test configuration; record actual scoped outcomes, not UI clicks or synthetic receipts. |
| Final QA / launch | Deferred by owner. Close individually verified checks in the [acceptance matrix](CHUNK-ACCEPTANCE-2026-12-18.md). No host has been deployed for this handoff. |

Before resuming: pin an exact commit, confirm `git status` is clean, record the deployment URL and non-secret evidence, and update this document when a check genuinely passes.
