# OmniSocial Backend

By default the tool runs only in the browser (localStorage). If you run the
backend, data is saved on the server, available from every device, the scheduler
puts posts into the publish queue at the right time, and AI gets
posts/accounts/outreach through the MCP.

The backend is optional, but the honest point is that without the backend some features
stay off: team/workspace and approval flow, real connection
status/verify, server sync, scheduler publish queue, client share links
and backend login. Without the backend the tool runs on localStorage
(writing posts, queue, calendar, outreach, manual analytics records,
copy-paste publish), but the features above do not work.
The backend does not publish on its own either: if there is a BulkPublish key it tries to,
and if there is not, the post goes to the copy-paste queue (details below).
There are 70 endpoints in total (the count is below); the test count is in the Files
section.

## What is inside

- `backend/` — Node.js + Express API, only one dependency (express)
- Database: SQLite, through Node's built-in `node:sqlite`. No separate database
  server, it is one file: `backend/data/omnisocial.db`
- Auth: register/login, password scrypt hash, JWT token (1 day)
- Scheduler: checks ready posts every minute, and when the time comes puts them in the publish queue
- MCP server: `backend/mcp-server.js`, 14 tools for AI tools

## Running on your own computer

You need Node 22.5 or newer (for node:sqlite).

```
cd backend
npm install
cp .env.example .env
```

Put `JWT_SECRET` in `.env`. How to make one:

```
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Then:

```
npm start        # http://localhost:3000
npm test         # 419 tests
# By default the server listens only on 127.0.0.1. To open it to the outside
# behind a reverse proxy, set HOST=0.0.0.0 deliberately (Cycle 9, 269).
```

Open the tool, and in the Library section there is a Backend part. Enter the address
`http://localhost:3000`, email and password and Create account, then
"Send data to server". On another device, log in and press "Get data from server".

## API endpoints (70 endpoints in total, 71 paths including the health alias)

The count: auth 11 + 7 resources CRUD 28 + analytics extra 3 + the other 6
(health, due, queue, queue retry, sync load/save) + connections 5 +
client share link 6 + team/workspaces 11 = 70. `/api/health` is an alias of
health, so the paths are 71.

Auth (11):

- `POST /api/auth/register` — create an account, you get a token
- `GET /api/auth/export` — all of your own data (never the token/password)
- `DELETE /api/auth/me` — delete the account, the password is required in the body
- To close registration, set `ALLOW_REGISTRATION=0` in `.env`; direct token from the browser is off by default (`ALLOW_DIRECT_TOKEN=1` only deliberately)
- `POST /api/auth/login`
- `GET /api/auth/me` — with the email_verified status
- `POST /api/auth/logout` — closes the token on the server (all devices)
- `POST /api/auth/change-password`
- `POST /api/auth/forgot-password` + `POST /api/auth/reset-password` —
  the reset token lasts 1 hour, once. The token goes to `AUTH_WEBHOOK_URL`
  (connect your own email service), and never appears in the API response. The truth:
  if `AUTH_WEBHOOK_URL` is not set, a false "sent" does not come, a clear response
  comes on 503 that no email service is set, contact the owner
  or the owner should run the `reset-password` CLI on the server. This response is the same
  for everyone, so whether an email exists does not leak. If the webhook is set and
  sending fails, it appears in the server log and the response hints that
  if the email does not arrive, it could be a problem with the service
- `POST /api/auth/verify-email` + `POST /api/auth/resend-verify` —
  on register the verify token goes through the webhook, expires in 24 hours.
  If there is no email service, the register/resend response says clearly that
  the verify email will not go (503 on resend, 502 when the webhook fails)

4 on each resource (list, create, update, delete), 7 resources in total = 28:

- `/api/posts` — platform, text, comment, media, date, time, status, recycle, result_reach/saves/clicks
- `/api/accounts` — platform, handle, note, connected
- `/api/outreach` — brand, from_account, date, status
- `/api/analytics` — date, platform, followers, reach, engagement, posts_count, source
  - `GET /api/analytics?platform=Instagram&days=30` — platform/range filter (days 7, 30, 90, 365, all)
  - `GET /api/analytics/summary?days=30` — the status of each platform+account: latest, growth, engagement %, series, totals.
    The truth: the summary says `live: false`, and if the env is set only
    `configured: true` appears. It is live only when a refresh has really succeeded
  - `GET /api/analytics/export.csv?platform=&days=` — CSV download
  - `POST /api/analytics/refresh` — live data hook. The truth: live numbers will come when the social
    accounts are connected through MCP/BulkPublish and `.env` has `ANALYTICS_API_URL` +
    `ANALYTICS_API_KEY`. The source's response: `{platforms:[{platform,followers,reach,engagement,posts_count}]}`.
    If not connected, a `not_connected` response comes, and a false number is not made
- `/api/library` — kind (hashtag/prompt/template/note/media), name, content
- `/api/bio-links` — name, url, sort
- `/api/inbox` — unified inbox: platform, account, sender, message, reply, status (new/read/replied/closed)

The other (6):

- `GET /health` — with a database check (`/api/health` is an alias for the old tool)
- `GET /api/posts/due` — ready posts whose time has come
- `GET /api/queue` — the status of the publish queue
- `POST /api/queue/:postId/retry` — put a failed ready post back in the publish line
- `GET /api/sync` and `POST /api/sync` — load/save all the data at once.
  The truth: if the server already has data, a push needs `base_version`
  (take the current `sync_version` from a pull). A push without a base,
  including an empty array, gets 409 `base_version_required` and nothing is
  saved/deleted. Only on a completely empty server does the first push
  work without a base
  (the frontend uses this). An account's `platform` is the real platform name
  (for example `Instagram`), and identity is separate from `handle`, so the 4 Instagram
  accounts are saved separately. A post's `sort_order`, all of outreach's
  statuses (`sent/followup/followup2/replied/closed`) + `status_date` +
  `status_dates` history, and the `sort` of bio/library also go in the sync

Connections (5) — connect once, disconnect whenever you like (CONNECT-TEAM.md):

- `GET /api/connections` — all connected accounts and status
- `POST /api/connections/start` and `POST /api/connections/complete` —
  the OAuth connect flow. On complete, it shows connected only when the provider verify confirms,
  otherwise pending + 409. The token is saved encrypted and
  never appears in the response
- `POST /api/connections/:id/refresh` — token refresh. The condition: we must have the refresh
  token (direct token mode) and the refresh endpoint must be set.
  In BulkPublish mode the token/expiry is with the provider, a refresh does not
  happen and the response says this clearly, a false "it is valid" reassurance is not given
- `DELETE /api/connections/:id` — disconnect, the token is deleted immediately

Client share link (6):

- `POST /api/posts/:id/share` — make a view-only link (the token is given once,
  it is a hash in the database, expires in 14 days)
- `GET /api/share-links` — a list of their own links for the owner: active/revoked,
  comment/approve/changes counts, the time of the last comment (never the token).
  The links of team posts are also shown to the workspace admin/owner
- `GET /api/share-links/:id/comments` — the comments/decisions that came on that link
  (only the person who made the link or the team admin/owner)
- `GET /api/share/:token` — public, only the post and comments, no login
- `POST /api/share/:token/comment` — client comment/approve/changes
- `DELETE /api/share/:id` — close the link (revoke)

Team / workspaces (11):

- `POST /api/workspaces`, `GET /api/workspaces`
- `PUT /api/workspaces/:id` — rename (owner)
- `DELETE /api/workspaces/:id` — delete the workspace (owner)
- `POST /api/workspaces/:id/leave` — leave the workspace; if the owner leaves,
  `owner_id` moves to a remaining owner
- `POST /api/workspaces/:id/invite`, `POST /api/workspaces/:id/accept`
- `GET /api/workspaces/:id/members`
- `PUT /api/workspaces/:id/members/:memberId` — change role
- `DELETE /api/workspaces/:id/members/:memberId` — remove a member
- `GET /api/workspaces/:id/audit` — audit log

The truth about team sharing: in a workspace only posts and social connections
are shared. Outreach, analytics, inbox, accounts, library and
bio-links are personal to each user and are not shown to the team. The `sharing` field
in the API response and `scope: personal` on the resource list make
this clear.

Every API call needs `Authorization: Bearer <token>`, except health and
auth.

Connect confirm (the honest rule): pressing OK alone does not show Connected.
Either a direct token must come, or the provider's verify endpoint
(`BULKPUBLISH_VERIFY_URL` / `UPLOAD_POST_VERIFY_URL`) must confirm from the server
that the account is really connected. If neither is there, the connection stays pending
and the API returns 409. Each account has its own connection row,
including all four Instagram accounts. An invite token expires in 7 days,
and the connect state in 30 minutes.

## Scheduler and publish

Every minute the scheduler checks: if a ready post's date/time has passed it
puts it in the publish queue.

- If `.env` has `BULKPUBLISH_API_KEY`, publishing through BulkPublish is attempted.
  When it publishes, the post becomes `posted`, and for a recycle post
  the next copy goes in as a draft (the workspace and author stay the same).
  Be sure to set `BULKPUBLISH_OWNER_USER_ID`: if it is not set the scheduler
  is fail-closed, no post is published with the key (everything is copy-paste).
  If it is set, only posts of that owner or their workspace will be published, and
  before publishing it checks that the post's chosen account is really
  connected. If it is not connected the post stays in copy-paste, and the reason
  is written in the queue
- If there is no key, the post goes into the `copy_paste` state. This means the time has come,
  copy the caption and post it yourself. The queue shows at `GET /api/queue`.

The BulkPublish contract was confirmed from the docs on 2026-12-12
(bulkpublish.com/integrations/mcp-server, @bulkpublish/mcp-server
README, schedule-post skill): the hosted MCP
`https://mcp.bulkpublish.com/mcp` is Streamable HTTP,
and the `Authorization: Bearer bp_...` key works. The publish flow:
the real `channelId` from `list_channels`, if there is media `upload_media`
then `mediaFileIds`, a `create_post` draft (`content`,
`channels: [{channelId, platform}]`, `timezone`,
`platformSpecific._firstComment`, `postFormat`/`postTypeOverrides`),
then `publish_post {postId}`. The old guessed fields (`text`, `account`,
`external_account_id`, `post_type`, `first_comment`, `media`,
`scheduled_at`, `publish_immediately`, `idempotency_key`) were not in the docs
and have been removed. Facebook Group, WhatsApp Business and
Reddit are not in BulkPublish's platform list, so they stay
copy-paste. A future post is not scheduled at the provider,
the scheduler sends it when it becomes due. The whole flow is tested on a mock MCP
(`backend/test/bulkpublish-mock.test.js`, 13 tests).
The truth that is still left (Issue 70, needs a real account):
the name of the handle field in the `list_channels` response,
the exact shape of the create/publish responses, and whether the initialize handshake is
required — these will be confirmed on a real connection. Until then the response
check is strict: if publish is not clearly confirmed the post is
never considered published, and the provider post id is saved in the queue detail.

## MCP server (for AI)

```
cd backend
node mcp-server.js
```

In the MCP config of Muse / Antigravity / Cursor:

```json
{
  "mcpServers": {
    "omnisocial": {
      "command": "node",
      "args": ["/path/to/OmniSocial/backend/mcp-server.js"],
      "env": { "OMNI_USER_ID": "1" }
    }
  }
}
```

Tools (14 in total): `list_posts`, `create_post`, `update_post_status`,
`delete_post`, `list_accounts`, `list_outreach`, `add_outreach`,
`analytics_summary`, `list_workspaces`, `list_connections`,
`list_team_members`, `list_inbox`, `update_post_result`, `publish_queue`.
`list_accounts` comes from the real connections (each account is a separate row).
The approval rule on workspace posts applies on MCP too: an editor can only do
draft/review, and an admin/owner will make it ready.
If the user in `OMNI_USER_ID` is not found, the MCP gives a clear error and stops,
and does not make an owner by itself. For the first setup you have to deliberately set
`OMNI_CREATE_USER=1`.

Then tell the AI: "make a ready post for Instagram for tomorrow at 9" — the post
goes straight into the database, and the scheduler will pick it up at the right time.

## Security

- Password is a scrypt hash, never plain
- JWT HS256, the secret is only in `.env`, there is no secret in the code
- Every query is a prepared statement, SQL injection is closed
- Input validation on every field, links with `javascript:` are rejected
- Rate limit: 20 per 15 minutes on auth, 300 per minute per IP on the API
- Security headers, CORS only for allowlist origins (`CORS_ORIGINS` env)
- `.env` and the database file are in `.gitignore`, and never go into Git

## Going live (free options)

Asad's steps are only these: make an account, connect the repo, put in the env
vars. The code is ready.

### Render (the easiest, free)

1. A free account on render.com, connect with GitHub
2. New Web Service, repo `AsadDev42/OmniSocial`, Root Directory `backend`
3. Build: `npm install`, Start: `npm start`
4. In Environment put `JWT_SECRET` (a long random string) and
   `CORS_ORIGINS=https://asaddev42.github.io`
5. Deploy. You will get an address, for example `https://omnisocial.onrender.com`
6. Enter that address in the tool's Library and log in/sync

Note: on Render free the disk is temporary, and on restart the SQLite file can be lost.
Keep exporting data backups from the tool, or take the route below.

### Railway / Fly.io

On both, you connect the repo and the `backend` folder deploys, the env vars are the same.
On Fly a volume can be attached, then the SQLite file stays safe:
set `DATABASE_PATH=/data/omnisocial.db` and attach the volume at `/data`.

### Vercel

Vercel is serverless, and the SQLite file does not last there. On Vercel keep only the
website/tool, and the backend on Render/Fly. Or move the database to Turso (free SQLite
cloud), after which only the db part of the code will change.

### The Firebase route

Like Flow-sync, Google Cloud/Firebase is also possible: this same Express app on
Cloud Functions, with Firestore in place of the database. This is separate work, we will do it whenever you
want. For now the SQLite backend is the lightest and free.

## Files

- `backend/src/server.js` — entry, .env load, scheduler start
- `backend/src/app.js` — all the endpoints, security, validation
- `backend/src/db.js` — SQLite schema and migrations
- `backend/src/auth.js` — scrypt + JWT
- `backend/src/scheduler.js` — publish queue worker
- `backend/mcp-server.js` — MCP tools
- `backend/test/` — api, connect-team, analytics, cycle3, cycle4, cycle5, cycle6, cycle7, cycle8, cycle9, cycle10, user100, cycle11, cycle12, cycle13, cycle14, cycle15, cycle16, cycle17, cycle18, cycle19, cycle20, cycle21, cycle22, cycle23, cycle24, cycle25, cycle26, cycle27, cycle28, cycle29, cycle30, cycle31, cycle32, cycle33, cycle34, cycle35, cycle36, cycle37, cycle38, cycle39, cycle40, sach-fixes, bulkpublish-mock and scan-fix tests, 419 tests in total, `npm test`
- `backend/.env.example` — the list of all env vars
