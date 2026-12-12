# Putting the tool online (permanent hosting)

The tool is **one app**: the API, the live inbox (WebSocket) and the dashboard run in one
process on one address. It needs:

* a host that keeps a Node/Docker process running all the time (WhatsApp sends messages to
  you the moment a customer writes; a sleeping server misses them),
* a PostgreSQL database (so orders, chats and your saved settings survive restarts),
* a public **https** address (Meta only calls https webhooks).

Static hosting (Netlify, Cloudflare Pages) does **not** fit. Prisma Compute does fit, with the
limits listed in Option A.

## Option A: Prisma Compute (free plan, what this tool is deployed on)

Prisma's own pricing page lists a free plan with no credit card: Compute 1M requests, 360 GB-hours
of memory and 4 vCPU-hours a month, and Prisma Postgres 200k operations and 2 GB. An idle app costs
nothing. Check the Prisma Console for what your workspace is on.

What works the same: login, Settings, Orders, confirm / reject, the AI answers to customers, the
WhatsApp webhook (a customer message wakes the app in milliseconds).

What is different, because Compute does not run WebSocket servers (Prisma plans them for early 2027)
and puts an idle app to sleep:

* **Inbox updates by polling.** The live connection never opens, so the Inbox re-reads itself every
  8 seconds while the page is open (it still uses the live connection on hosts that have it).
* **Order statuses are pulled on demand.** The once-a-minute timer does not run while the app
  sleeps, so the Orders page fetches changes from the store's admin panel when it is open (at most
  every 45 seconds) and when you press Refresh.
* No persistent disk: everything is in the database, which is how the tool already works.

**What was set up** (from `whatsapp-tool/`):

* `deploy/prisma-compute/`: the Prisma Composer module (same pattern as the website's
  `deploy/prisma-compute/`). `scripts/stage-compute.mjs` builds the tool into `.compute-artifact/`
  (API, dashboard, production `node_modules`, 31 MB) and Compute uploads that folder as it is.
* Two Prisma projects in your workspace: `whatsapp-tool` (the app, holds its settings as project
  environment variables) and `whatsapp-tool-db` (its own Prisma Postgres, in `ap-southeast-1`).
  Composer refuses to deploy into a branch that already holds a database it did not create, which
  is why they are separate. This database is **not** the website's.
* Project environment variables on `whatsapp-tool` (production): `NODE_ENV`, `JWT_SECRET`
  (generated, it encrypts the keys saved in Settings), `DATABASE_URL`, `OWNER_EMAIL`.

**The one thing you add yourself: the login password.** Run this from
`whatsapp-tool/deploy/prisma-compute`. Use a long password: the dashboard is on the public internet.

```bash
$env:OWNER_PASSWORD = "your long password"        # PowerShell. In bash: export OWNER_PASSWORD="..."
npx prisma project env add OWNER_PASSWORD --role production
npx prisma deploy module.ts --yes
```

If typing into the terminal is awkward, double-click `set-owner-password.cmd` in this folder (it asks
for the password with hidden typing, saves it and redeploys), or add `OWNER_PASSWORD` as a
**production** variable of the `whatsapp-tool` project in the Prisma Console (Environment) and then run
`npm run deploy:compute` from `whatsapp-tool/`. Changed variables only reach the app in a new service
version, which is why every stage writes a `build-info.json` stamp: each deploy is a new version.

The first start with a password creates the owner login (`OWNER_EMAIL` + `OWNER_PASSWORD`); an
existing database keeps its owner, so changing the password later is done in the database, not here.

**Deploying again** after a code change: `npm run deploy:compute` from `whatsapp-tool/` (builds,
stages, deploys; the address stays the same). Settings changes made in the dashboard live in the
database and survive deploys.

**Under a path of your own website.** The built dashboard is prefixed with
`/whatsapp-automation-tool/`, and the tool answers that prefix as well as its own root, so a website
can forward that path to the tool and both addresses work. If you do, Meta's webhook address is the
one shown in Settings with the prefix. The tool sees the forwarding website as the visitor, so its
login rate limit is then shared by everyone who signs in through it.

## Option B: Render (everything works, paid)

1. Push the repository (with `render.yaml` at its root and the `whatsapp-tool/` folder) to
   GitHub on the branch you want to run.
2. Render dashboard → **New → Blueprint** → pick the repository and branch → it reads
   `render.yaml`.
3. It asks for `OWNER_EMAIL` and `OWNER_PASSWORD` (your dashboard login; Render's form takes the
   password as typed, `#` included). Because the dashboard is on the public internet, use a
   long password, not a short one. `JWT_SECRET` and `DATABASE_URL` are filled in automatically.
   Click **Apply**.
4. When the service is live, open its `https://….onrender.com` address and log in.
5. Optional: Settings → Custom domain, e.g. `bot.your-domain.com`.

`autoDeploy` is off: after changing code use **Manual Deploy** in Render.

> `render.yaml` follows Render's Blueprint format but was written without a Render account to
> test it. If Render rejects a field, the error names it; the values above are all that is
> needed: one Docker web service on `whatsapp-tool/Dockerfile`, one Postgres, and the four
> environment variables.

## Option C: any Docker host (VPS, Railway, Fly.io)

```bash
cd whatsapp-tool
cp .env.example .env        # fill in OWNER_EMAIL, OWNER_PASSWORD, JWT_SECRET, POSTGRES_PASSWORD
docker compose up -d --build
```

Put HTTPS in front of port 4000 (Caddy, nginx, or the host's own proxy). On Railway or Fly.io,
create a service from `whatsapp-tool/Dockerfile`, add a PostgreSQL database, and set
`NODE_ENV=production`, `JWT_SECRET`, `OWNER_EMAIL`, `OWNER_PASSWORD` and `DATABASE_URL`.

## After it is online: connect everything from the dashboard

Log in, then open **Settings** and go top to bottom:

1. **Store (optional).** Enter your store's website address, open Advanced options and paste the
   store's API key if it has one. Check store → Import products. Skip this step if you only want the inbox.
2. **WhatsApp number.** Follow the steps shown on the card (Meta developer app → Phone number ID,
   permanent access token, App secret). Check number → Save & connect. The store's products are
   pulled in automatically at that moment.
3. Copy the **Callback URL** and **Verify token** that appear on the card into Meta →
   WhatsApp → Configuration → Webhook, and subscribe to **messages**.
4. **WhatsApp catalogue** (optional). Paste the Catalog ID from Meta Commerce Manager, save, then
   **Add** the products customers should see inside WhatsApp. The access token from step 2 must
   include the `catalog_management` permission.
5. **AI assistant.** Paste your OpenAI (or compatible) API key → Test connection → Save.
6. **Replies & orders.** Start on *Review first*; switch to *Automatic* when you trust the answers.
7. Send a message to your WhatsApp number from another phone and watch it arrive in the Inbox.
8. Place a test order through the chat: it appears on **Orders** as *Needs confirmation*. Press
   **Confirm order** and it shows up in the website's admin panel; change its status there and it
   follows on the Orders page within a minute.

All of these are stored encrypted in the tool's database and apply immediately: no restart, no
environment variables to edit.

## Things to know

* **Back up the database** (`npm run backup -w @wat/api` with `DATABASE_URL` set, or your host's
  backups). It holds orders, chats and the saved connections.
* **`JWT_SECRET` encrypts the saved keys.** If you change it, the saved WhatsApp token, app
  secret, AI key and store key must be entered again.
* **`OWNER_EMAIL` / `OWNER_PASSWORD` only create the first login.** Once the database has an
  owner, changing them in the host's settings does not change the login. In a local `.env` file,
  put a password that contains `#` in double quotes.
* The first start prints warnings until you connect things; they disappear as you do.
* Products are changed in the website's **admin panel**, not here. Use **Refresh products** in
  Settings → Store after a price or stock change; connecting a WhatsApp number or another store
  pulls them in automatically.
