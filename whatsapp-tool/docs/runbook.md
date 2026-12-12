# Operations runbook

Day-to-day running of the WhatsApp Automation Tool: how to tell what state
it is in, what to do when something looks wrong, and how backups work.
Everything here uses the shipped endpoints and scripts only.

## Checking the state of the tool

| Question | Where |
| --- | --- |
| Is the process up? | `GET /health` (public). 200 = up. |
| Is it LIVE on the real number? | `GET /ready` (public): `mode` is `live` or `stub`; `checks.whatsappEngine` says which adapter runs. |
| Is the database answering? | `GET /ready`: `checks.database` is `ok`, `error` (returns 503), or `memory` (no DATABASE_URL; data is lost on restart). |
| What is misconfigured? | `GET /ready`: `configWarnings` lists every degraded-but-safe mode in plain language. |
| How busy is it? | `GET /metrics` (owner login): conversation, message, order and AI queue counts, plus uptime. |
| Who did what? | `GET /audit` (owner login): logins, settings changes, catalogue syncs, order moves, payment decisions. The dashboard shows the latest entries. |

## Common situations

**Dashboard says STUB MODE.** No real WhatsApp number is connected.
Messages are handled by the built-in test engine. To go live, set
`WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_VERIFY_TOKEN` and
`WHATSAPP_APP_SECRET` in the server environment and restart. Boot refuses a
half-configured set on purpose.

**The API will not start and prints "Invalid configuration".** Read the
listed problems; each names the exact variable. Typical causes: only one of
`WHATSAPP_TOKEN` / `WHATSAPP_PHONE_NUMBER_ID` set, Cloud API selected
without `WHATSAPP_APP_SECRET` or `WHATSAPP_VERIFY_TOKEN`,
`NODE_ENV=production` without a 32+ character `JWT_SECRET`, or
`AI_PROVIDER_MODE=http` without `AI_API_BASE_URL` / `AI_API_KEY`.

**Login returns 429.** The login rate limit (default 10 attempts per IP per
15 minutes) is doing its job. Wait for the `Retry-After` window, or raise
`RATE_LIMIT_LOGIN_MAX` if the owner shares an IP with many users.

**Meta cannot verify the webhook.** Check that `WHATSAPP_VERIFY_TOKEN`
matches the token typed into the Meta app dashboard character for character,
and that the callback URL ends with `/webhooks/whatsapp`.

**Webhooks arrive but nothing answers.** Open the conversation in the
inbox: if the banner says automation is PAUSED, the chat was handed to the
owner (hard stop). Reply yourself (which resumes automation) or press
"Resume automation".

**A payment screenshot produced no order.** By design: payments sit in the
Payments queue until the owner approves them. Check the verdict and the
freshness flag there; rejections draft a polite note to the customer for
approval like any other draft.

**Customers get no AI replies at all.** Draft mode is ON by default: the
assistant drafts and the owner approves. That is the safe setting. Replies
only auto-send when draft mode is off AND the conversation's auto-send is
on AND the draft passes the grounding check.

## Backup and restore

```bash
# Backup (writes ./backups/wat-backup-<timestamp>.sql.gz)
DATABASE_URL=postgres://... npm run backup -w @wat/api

# Restore into the database named by DATABASE_URL (asks for typed RESTORE)
DATABASE_URL=postgres://... npm run restore -w @wat/api -- ./backups/wat-backup-YYYYMMDD-HHMMSS.sql.gz
```

Both need the PostgreSQL client tools (`pg_dump`, `psql`) on PATH. Take a
backup before every restore and before every deployment. Schedule the
backup command on the server (cron) for unattended protection; keep at
least the last 7 daily dumps.

## Shutdown and restart

SIGINT/SIGTERM trigger a graceful shutdown: the HTTP server stops accepting
connections, in-flight requests finish, then the database pool closes. If
shutdown exceeds `SHUTDOWN_TIMEOUT_MS` (default 10 s) the process exits
with an error log line so a stuck connection cannot hang a deploy forever.

## Logs

One JSON object per line. Every request gets an `X-Request-Id`; quote it
when reporting a problem. Secrets are redacted by key name and by value
shape before anything is written, so logs are safe to keep and share for
debugging. Set `LOG_LEVEL=debug` temporarily for more detail; health probes
log at debug level only.
