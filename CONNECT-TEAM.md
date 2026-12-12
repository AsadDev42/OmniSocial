# Connect once, disconnect whenever you like, team alongside

This file covers three things: connecting socials once, disconnecting at
any time, and adding a team.

## What Asad has to do, only once

1. Run the backend and log in from the tool's Library (see BACKEND.md).
2. In the Connect section, press **Connect, once** on each platform.
3. Write the handle, for example `@pixel_2tech`. The BulkPublish screen will open.
4. Approve once on that platform there. That is all, this happens only once.
5. Come back to OmniSocial and press OK. On this, the backend verifies with the provider
   server-to-server (when `BULKPUBLISH_VERIFY_URL` / `UPLOAD_POST_VERIFY_URL` are
   set in the backend `.env`). Only when the provider confirms does the status
   show **Connected**.

The honest accounting: pressing OK alone does not show Connected. If the verify
route is not set or the provider does not confirm, the connection stays **pending**
and the API returns 409, and a false Connected is never shown. Without
backend login, the tool only shows the browser's own mark (the checklist),
and the real confirmation comes only from the backend.

Once it is verified it will not ask you to log in again and again. The connection stays saved in the backend
database, and every device gets the same status.

## How the connection stays saved

- In BulkPublish mode the real OAuth token stays with BulkPublish.
  OmniSocial only saves the provider reference (which account is connected).
  The token never reaches us, so there is no question of it leaking.
- In direct OAuth mode the access and refresh tokens are saved in the backend database
  encrypted with AES-256-GCM. The encryption key is only in the backend's
  `.env` (`TOKEN_ENCRYPTION_KEY`). The token is never sent back to the frontend,
  and never goes into Git.
- The condition for token refresh is clear: a refresh happens only when the refresh
  token is saved with us encrypted (direct token mode) AND the refresh
  endpoint is set (`<PROVIDER>_REFRESH_URL` or `TOKEN_REFRESH_URL`).
  When both are true, as expiry gets close the scheduler refreshes by itself and saves the new
  token encrypted.
- In BulkPublish mode the token is with the provider, we have no refresh
  token at all, so OmniSocial cannot refresh and also does not give the
  reassurance that "the token is valid". Expiry/reconnect is with the
  provider there; the API response says this clearly
  (`expiry_managed_by: provider`, `refresh_supported: false`).
- If a refresh cannot happen or the saved expiry passes, **Reconnect** appears only on
  that account. The other accounts keep working, and not everyone has to
  log in again.

## Disconnect, whenever you like

- In the Connect section each connected account has a **Disconnect**
  button. Confirm, and that is it.
- The backend deletes the token at that moment, and the status immediately becomes
  **Not connected**.
- To connect again, press **Connect, once** from the same place.
- In BulkPublish mode also go there and remove the channel, so that
  access is closed at the provider too.

## All platforms, with the truth about MCP support

The tool has 19 platform types in total: they are in the connect rows, composer, live preview,
accounts, analytics and best time. The character limit is the composer's
limit. In some places the real limit depends on the type of post, for example on YouTube this is the
description limit and the title is 100 characters, and the limits for Snapchat and
Mastodon are approximate or depend on the instance.

| Platform | Character limit | BulkPublish | Upload-Post | PostFast | Status |
|---|---:|---|---|---|---|
| Instagram | 2,200 | Yes | Yes | Yes | Works now |
| Facebook Page | 63,206 | Yes | Yes | Yes | Works now |
| Facebook Group | 63,206 | Not confirmed | Not confirmed | No | Roadmap, manual posting for now |
| LinkedIn Profile | 3,000 | Yes | Yes | Yes | Works now |
| LinkedIn Page | 3,000 | Yes, connect separately | Yes, choose the page | Yes | Works now |
| YouTube | 5,000 | Yes | Yes | Yes | Works now |
| TikTok | 2,200 | Yes | Yes | Yes | Works now |
| X (Twitter) | 280 | Yes | Yes | Yes | Works now |
| Threads | 500 | Yes | Yes | Yes | Works now |
| Pinterest | 500 | Yes | Yes | Yes | Works now, needs a board |
| Snapchat | 250 | Yes | No | No | Works now through BulkPublish |
| WhatsApp Business | 4,096 | No | Yes for messages/templates, no feed posts | No | Messages only, broadcast with opt-in |
| Telegram Channel | 4,096 | Yes, bot token | Yes | Yes | Works now |
| Discord | 2,000 | Yes, bot | Yes | No | Works now through BulkPublish or Upload-Post |
| Reddit | 40,000 | Not in the new list | Yes | No | Works now through Upload-Post |
| Google Business Profile | 1,500 | Yes | Yes | Yes | Works now, needs a location |
| Bluesky | 300 | Yes, app password | Yes | Yes | Works now |
| Mastodon | 500 | Yes | Yes | No | Works now through BulkPublish or Upload-Post |
| Tumblr | 4,096 | Yes | No | No | Works now through BulkPublish |

The honest points:

- BulkPublish's own supported list has 15 platforms. Facebook Page
  and LinkedIn Profile/Page come inside the same Facebook/LinkedIn connection,
  so they are counted separately in the table. Facebook Group and WhatsApp
  Business are not in that list. Reddit was in the old guide but is not in the new
  supported list, so it is not written as confirmed.
- On Upload-Post, WhatsApp Business is for messages and templates, it does not publish
  feed posts. Broadcast goes only to people who have opted in.
- For Facebook Group there is no confirmed MCP route yet. In the tool you can write the
  post, schedule and preview it, but publishing is manual for now.
  Direct Meta OAuth is on the roadmap.
- Bluesky connects with an app password, Telegram with a bot token and Discord with a server bot.
  The real password is not given anywhere.

## Adding a team

The tool has a **Team** section. Backend login is required.

1. The workspace is created automatically on the first login. To make a new one, write a name
   and press **Create workspace**.
2. In **Add member**, enter their email and choose a role, then press **Invite**.
3. The invite token will appear on screen once. Send it to that person
   (by WhatsApp or email). The token is saved as a hash in the database
   and is not shown again.
4. That person makes a backend account with their email and logs in, then in the Team
   section enters the workspace number and token and presses **Join team**.
5. The members list shows each person with their role. The owner can
   change roles and remove members. Access closes the moment someone is removed.

### Roles

| Role | What they can do |
|---|---|
| Owner | Everything: connect/disconnect, invite, change roles, approve |
| Admin | Connect/disconnect, invite (editor/viewer), approve, remove members |
| Editor | Write posts, send them to draft and review |
| Viewer | View only |

Approval flow: an editor writes a post and sends it to **review**. An admin or
owner looks at it and makes it **ready**, and then the schedule runs. An editor cannot
approve on their own, the backend stops it.

The truth about team sharing: in a workspace only **posts and social connections**
are shared. Outreach, analytics, inbox, accounts, library and
bio-links are **personal** to each user and are not shown to the team (they
have no workspace_id at all). The API response says this clearly too
(the `sharing` field and `scope: personal` on the resource list).

## Security accounting

- Tokens: encrypted at rest, never in the frontend/Git.
- Set `TOKEN_ENCRYPTION_KEY` in the backend `.env` and never change it.
  If the key is changed, old tokens will not decrypt and accounts will ask to
  be connected again. How to make one is in `backend/.env.example`.
- Audit log: who connected, disconnected, refreshed, invited, changed a role
  and approved, and when, is all written in the backend
  (`GET /api/workspaces/:id/audit`, owner/admin only).
- Invite tokens and OAuth state are saved in the database only as hashes.
- Only an owner/admin can connect/disconnect, not an editor/viewer.

## API summary

- `POST /api/connections/start` — start connecting, provider page + state
- `POST /api/connections/complete` — connected is saved only when the provider verify
  confirms, otherwise it stays pending and 409 is returned
- `GET /api/connections` — status list, never the token
- `DELETE /api/connections/:id` — disconnect, delete the token
- `POST /api/connections/:id/refresh` — token refresh hook
- `GET/POST /api/workspaces` — workspaces
- `GET /api/workspaces/:id/members` — members list
- `POST /api/workspaces/:id/invite` — email invite, token once
- `POST /api/workspaces/:id/accept` — join with the invite token
- `PUT /api/workspaces/:id` — rename the workspace (owner)
- `DELETE /api/workspaces/:id` — delete the workspace (owner)
- `POST /api/workspaces/:id/leave` — leave the workspace; if the owner leaves,
  owner_id moves to a remaining owner
- `PUT/DELETE /api/workspaces/:id/members/:memberId` — change role, remove
- `GET /api/workspaces/:id/audit` — audit log
