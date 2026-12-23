# Optional OmniSocial backend

The browser app runs without this service. Run the Node.js backend for authenticated workspaces, client review links, personal sync, and a deployment that can be configured for publishing providers. The public GitHub Pages app does not run this service.

For later hosting, start with the [portable backend handoff and deferred verification](docs/product/HOSTED-BACKEND-HANDOFF.md).

## First local start (API only)

Use Node.js 22.13+ on the 22.x line, or Node.js 24+, with npm. Earlier
22.x releases lack the SQLite function API the backend uses. From a fresh
checkout:

```sh
cd backend
npm ci
test -f .env || cp .env.example .env
```

In PowerShell, use `if (-not (Test-Path .env)) { Copy-Item .env.example .env }`
for the copy step. Keep any existing `.env`.

Edit the private `backend/.env` **before** running the server. The example
selects production checks, so copying it alone does not start the app.

| Setting | First local rehearsal |
| --- | --- |
| `JWT_SECRET`, `TOKEN_ENCRYPTION_KEY` | Set two different, randomly generated 32-byte values in hexadecimal, one for each setting. Use the generator next to these settings in `.env.example` locally. Keep the values out of Git and shared logs; keep the same values across restarts. |
| `HOST`, `PORT` | `127.0.0.1`, `3000`. This listens only on this computer. |
| `DATABASE_PATH` | Leave blank for the persistent `backend/data/omnisocial.db` file, or set an absolute path in a private, writable directory. Keep that file and its SQLite sidecars together. |
| `OMNI_HOSTED_UI`, `OMNI_SCHEDULER_MODE` | `0`, `off`. The server exposes the API but does not serve the planner, start the publishing worker or refresh provider tokens. |
| `ALLOW_REGISTRATION` | `1` for first local signup. Close registration when you no longer need it. |
| `CORS_ORIGINS` | `http://127.0.0.1:8080` for the separate local browser preview. If your frontend uses a different address, set its exact origin here. |
| Provider and email credentials | Leave them unset. Workspace signup and draft storage do not need them. Email verification won't send without an email service. |

```sh
npm start
```

Check `http://127.0.0.1:3000/health` for `ok: true`, `db: true`, and
`scheduler.mode: "off"`. The API's root is not the planner. From a
[separate, static-only browser preview](README.md#development), enter
`http://127.0.0.1:3000` in **Settings → Account and sync → Backend address**
and choose **Create account**. The first account owns its initial workspace.
The optional [same-origin planner](#hosted-planner-and-subscription-rehearsal)
uses a different mode. Never point a generic static file server at the
configured backend checkout or its data directory.

Signed-in screens that need a verified channel still show connection setup.
The browser's no-account planner is separate from this server. See the
[first-start QA evidence](docs/product/QA-FIRST-LOCAL-BACKEND-START.md).

- Run `npm test` from `backend/` to discover all backend tests and exercise local HTTP. If local socket access is blocked, use `npm run test:isolated` for application coverage and report it separately. Neither command verifies real provider delivery. Older reports citing 419 tests are historical; use the [current QA record](QA-JOURNEYS-2026-12-13.md).
- Personal data sync is versioned. If the server copy changes, export a local backup and review the download before replacing browser data. Sync does not automatically merge competing edits.
- Team roles and invitations are described in the [workspace guide](CONNECT-TEAM.md). Read the [optional publishing guide](MCP-CONNECT.md) before adding a provider. The [WhatsApp companion](WHATSAPP-TOOL.md) runs separately.

For a hosted deployment, keep runtime secrets, recovery configuration and
SQLite private. Use an explicit persistent database path, a single writer,
a separately configured exact HTTPS frontend origin and a trusted proxy.
The local loopback settings above are not a production deployment recipe.

Before any existing hosted deployment, back up the SQLite database and verify migrations on staging. Configured keys, a passing health check, and isolated test fixtures do not prove live delivery or production readiness.

## API request logs

Use the response's `X-Request-Id` to match a request with its diagnostic entry. The app logs the HTTP method, registered route template, status, and duration. Requests without a route label get a fixed label. Unexpected failures report the same request ID without logging the raw error object.

Keep raw URLs, query strings, headers and bodies out of proxy or hosting access logs for private links. Those logs are controlled separately from OmniSocial. This change does not inspect or remove historical entries.

## Team Carousel release checklist

1. **Verify the machine.** Use a supported Node.js version (the release smoke
   was exercised on Node 22.13.0 and 24.24.0 on Linux x64). From `backend/` run
   `npm ci --omit=dev`; do not omit the platform's optional Sharp binaries.
   Run `npm run smoke:carousel-release` on the intended runtime. It boots the
   actual server in production mode with a disposable SQLite database,
   verifies restart and a consistent SQLite snapshot restored to a second
   database, and checks Viewer permissions and ordered original downloads.
   It does not read the real `.env`, connect providers, or test a hosted URL.
2. **Verify durable storage.** Set `DATABASE_PATH` to an absolute path on a
   mounted, writable persistent volume. Keep the SQLite database and its WAL
   and SHM files on that same volume. Use a single writer service unless the
   storage and concurrency architecture has been tested separately.
   Browser JSON exports do **not** back up Team Carousel original files.
3. **Configure safe staging.** Run with `NODE_ENV=production`, HTTPS at the
   host or trusted proxy, explicit `CORS_ORIGINS`, and stable JWT and token
   encryption secrets. Keep secrets in protected configuration. Keep
   provider, email and WhatsApp credentials unset during this check. Create
   the test users while registration is open, then close registration if
   staging is invite-only. Use synthetic data only.
4. **Run the hosted product journey.** Verify allowed-origin access from
   **Settings → Server settings**, then use separate Owner and Viewer
   sessions. In **Queue → Team carousel media**, upload two images, reorder
   and save. Preview and download both as Viewer. An unrelated workspace
   must not see the manifest or originals. Restart the actual hosted service,
   sign in again, and compare slide order and downloaded bytes. Confirm the
   post stays Draft and requires a separate publication verification.
5. **Prove a real restore.** Stop all production worker processes before a
   migration or change to the database file. Create a verified snapshot in a
   private directory, using the explicit source path and a new destination:

   ```sh
   node scripts/snapshot-sqlite.cjs --source /srv/private/omnisocial.sqlite --out /srv/private/backups/before-rollout.sqlite
   ```

   The command includes committed SQLite WAL data, checks the copy, and refuses
   to overwrite an existing destination. Run it from `backend/`. Use an
   access-controlled filesystem that supports hard links (set private ACLs on
   Windows). Do not use a public web directory or check snapshots into Git.
   Keep an encrypted off-host copy and protect runtime secrets separately;
   snapshots still contain private application data and are not encrypted by
   this command.

   To rehearse, use the same command with the snapshot as source and a separate,
   new rehearsal path as output. Point only an isolated instance at that copy
   with `OMNI_SCHEDULER_MODE=off`, no production provider/email credentials,
   and rerun the Viewer test with synthetic data. Never restore over the running
   database. After a real cutover, rollback to an old runtime requires restoring
   its matching pre-upgrade snapshot; first account for any intervening writes.

## Docker package rehearsal

The default Compose service runs the API; set `OMNI_HOSTED_UI=1` to include the served planner at `/OmniSocial/` and website at `/OmniSocial/website/`. Make the first rehearsal on a trusted machine, not against the production volume:

```sh
OMNI_HOSTED_UI=1 OMNI_SCHEDULER_MODE=off ALLOW_REGISTRATION=0 \
OMNI_BIND_ADDRESS=127.0.0.1 OMNI_PORT=3300 OMNI_CONTAINER_NAME=omnisocial-rehearsal \
  docker compose -p omnisocial-rehearsal up --build
```

Supply fresh, rehearsal-only runtime secrets privately as described above. Keep provider, email, Stripe and WhatsApp credentials unset. The distinct Compose project gives the rehearsal a separate named volume, and the port is bound to loopback. Do not substitute the production project, database or volume. `ALLOW_REGISTRATION=0` closes signup; existing `REGISTRATION_OPEN` Compose configuration is accepted as an alias when `ALLOW_REGISTRATION` is absent. The production scheduler setting is unchanged.

After startup, check **/health**, **/OmniSocial/** and **/OmniSocial/website/**, and verify the scheduler mode is `off`. From the repository root, run `node scripts/qa_docker_hosted_release.cjs` after installing backend dependencies to emulate the runtime stage's copies and verify every browser precache asset. That quick check runs the actual production entry on loopback, but is not a Docker build, persistent-volume test, or hosted provider receipt.

On a Docker-capable machine, run `bash scripts/qa_docker_volume_release.sh` to verify a same-volume restart and recover an exact synthetic workspace and draft from a SQLite checkpoint into a fresh volume. The test checks overwrite refusal and starts the recovered service with signup and the scheduler off. No production data or credentials are used.

## Hosted planner and subscription rehearsal

For a single-origin deployment, install dependencies with `npm ci --prefix backend` in a full checkout. Keep the repository private to the server process. Set the following in the server environment before running `npm start --prefix backend`.

| Setting | Configuration |
| --- | --- |
| OMNI_HOSTED_UI | Set to 1 to serve the offline app manifest's allowlisted files under /OmniSocial/. The default is API only. |
| JWT_SECRET | Use a stable, randomly generated secret kept outside the repo. |
| DATABASE_PATH | Use a persistent SQLite path with tested backups. Run one instance. |
| CORS_ORIGINS | Use the exact HTTPS origin of this installation. Terminate TLS at a trusted proxy. Configure HOST, PORT and TRUST_PROXY for that proxy. |
| ALLOW_REGISTRATION | Use 0 on a private installation, or `first` to let only the very first account in. Explicitly open registration on an isolated signup rehearsal host. |
| OMNI_SCHEDULER_MODE | Use off for rehearsals. Enable only after the authorized delivery checks. |
| OMNI_PUBLIC_ORIGIN | Canonical HTTPS origin without a path or trailing slash, required for the sandbox return to /OmniSocial/#team and for the confirm and stop links in e-mails. |
| SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, COMPANY_EMAIL | The mail account of your own domain, for the e-mails in Settings, Notifications, By e-mail. Without it nothing is sent. The scheduler must be active. |
| OMNI_STRIPE_TEST_KEY | Optional secret test key from the isolated Stripe sandbox. Leave blank to disable checkout. Never put this key in the browser, a repository or a chat. |

Check /health, /OmniSocial/ and /OmniSocial/website/. The first visit preselects this server. The user can review the destination before sending credentials. Saved destinations and invitation checks remain in place. Static GitHub Pages still needs a separate server for connected features.

For the subscription rehearsal, configure Stripe's test customer portal to permit cancellation. In Team, the primary workspace owner can unfold **Test subscription**, choose a plan, period and channel count, verify the total and start test Checkout. Return to the same workspace and refresh status. The server queries the stored Stripe Checkout session with its expanded subscription. A redirect cannot grant access. Manage or cancel opens the test customer portal. An open checkout can be resumed with its original quote. After expiry or cancellation the owner can choose a new plan.

Only test mode is implemented. No real payment or access enforcement occurs. A live release still needs the business's plan limits, tax and refund policy, provisioning and cancellation rules, webhook reconciliation, provider verification and a production deployment. The additive test_checkout table holds the latest session reference and quote per workspace and primary owner. Remove the sandbox key and restart to disable it. Clear test subscriptions in the sandbox before deleting the test workspace. Turn off OMNI_HOSTED_UI to restore API-only operation.
