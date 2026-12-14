# WhatsApp Automation Tool (v1.0)

A web tool that runs a business WhatsApp number through the **official Meta
Cloud API**, so the owner can work from any browser without depending on the
phone app staying logged in. It is built for a small online store: one inbox
for every customer chat, the store catalogue and checkout inside WhatsApp, and
an AI assistant that answers only from real store data, drafts first, and
hands anything it cannot verify to the owner.

**Status: all five build phases are complete.** Owner login (scrypt-hashed
password, JWT sessions), PostgreSQL persistence with SQL migrations
(in-memory repositories when no database is configured), the full Cloud API
adapter, a live web inbox, the store module (catalogue sync, carts, guided
checkout, orders, PDF invoices), the AI layer (grounded answers with a
draft-approval queue, voice notes in and out, photo product matching, payment
screenshot verification behind a mandatory human confirmation gate), and the
hardening layer (structured logs with secret redaction, rate limits,
security headers, readiness/metrics/audit endpoints, boot-time config
validation, backup/restore scripts, graceful shutdown).

The live WhatsApp connection activates the moment the owner's Meta
credentials are set in the server environment (supplied through the secure
route only, never in chat or in this repo). Until then the built-in **stub
engine** runs the whole app end to end, and the dashboard says so plainly.

> **Inside OmniSocial.** This tool lives in `whatsapp-tool/` of the OmniSocial repository and is a
> separate npm project (own `package.json`, build and tests). OmniSocial's **WhatsApp** section shows
> whether it is running (it reads `GET /ready`) and opens its dashboard. Start it with `npm install`,
> `npm run build`, then `npm start`; the dashboard is at `http://localhost:4000`. To let a hosted
> OmniSocial page read the status, set `STATUS_CORS_ORIGINS` (see `apps/api/.env.example`).
> The store integration is optional: without a store connected the tool uses clearly labelled test
> products, and the inbox, AI replies and takeover controls work on their own.

## What it does (v1)

1. One web inbox for all WhatsApp conversations, reply from anywhere, with
   live WebSocket updates.
2. Send and receive through the official Cloud API (webhooks with signature
   verification, templates, media upload/download with a size cap).
3. Store data inside the tool: products, prices, sizes, orders, policies,
   synced from the store backend (or the clearly labelled test fixture).
4. Guided in-chat checkout: browse, cart, details, confirm. The order then
   waits on the Orders page until you confirm it (see "Orders: who does what").
5. AI customer assistant grounded in real store data; unverifiable answers
   are blocked by a grounding check, and draft mode (ON by default) means
   the owner approves every AI reply before it is sent.
6. Voice in, voice out: a customer voice note is transcribed, answered, and
   replied to as a voice note (approval still applies in draft mode).
7. Photo product match against the synced catalogue.
8. Payment verification: a payment screenshot is OCR-checked against the
   order (amount + freshness). **No order is ever created from a screenshot
   without the owner pressing Approve.** WhatsApp-first payments are verified
   the same way and only then become orders.
9. Human takeover with a hard stop: when the assistant hands a chat to the
   owner (or the owner pauses automation), no automation answers that chat
   again until the owner replies or resumes it.
10. Operations built in: `/health` (liveness), `/ready` (live vs stub mode,
    database state, config warnings), `/metrics` (live counts), `/audit`
    (logins, settings changes, order moves, payment decisions).

## Layout

```
apps/
  api/          Node.js + TypeScript API (Express)
    src/
      config/   Environment config + boot-time validation
      health/   GET /health
      ops/      GET /ready, GET /metrics, GET /audit, audit writer
      auth/     Owner login (scrypt + JWT), route guard, owner seeding
      db/       Repository interfaces with PostgreSQL and in-memory
                implementations; SQL migrations in apps/api/migrations
      whatsapp/ Adapter interface, Cloud API adapter, stub engine, webhook
                routes and the shared webhook payload parser
      inbox/    Message pipeline (persist, broadcast, reply, mark read,
                takeover mute) and the owner inbox API
      store/    Store backend client (fixture + HTTP), catalogue sync,
                carts, guided checkout state machine, orders, PDF invoices
      ai/       Grounded assistant (draft mode, auto-send rules, handovers),
                provider bundle (fixture + OpenAI-compatible HTTP), payment
                verification with the mandatory human gate
      lib/      Structured logger with redaction, rate limiter, security
                headers, request logging, shared HTTP error type
      queue/    Job queue interface + in-memory implementation
      ws/       Event hub + WebSocket server for live inbox updates
    migrations/ SQL schema migrations (0001..0004), applied at boot
    tests/      Vitest suite (parser, adapter, inbox, Postgres repos on
                pg-mem, store, AI, hardening)
    scripts/    smoke.ts (end-to-end check), migrate.ts, backup.sh,
                restore.sh
  web/          React + Vite + TypeScript dashboard (Login, live Dashboard
                with mode banner + metrics + audit tail, Inbox with draft
                approvals and the takeover pause/resume control, Orders with
                store-sync status, Payments queue, Settings: connect the
                store / WhatsApp number / AI, automation mode, business
                details, shop rules). No Products page: products are managed
                in the store's own admin panel.
packages/
  shared/       Types shared by api and web (@wat/shared)
docs/           architecture.md, runbook.md, DEPLOY.md (putting it online)
Dockerfile           one image: API + dashboard on one port
docker-compose.yml   app + postgres + redis for a single server
```

## Setup

Prerequisites: Node.js 20+ and npm. PostgreSQL is optional locally (the app
falls back to in-memory repositories and says so in `/ready`). Docker is
only needed for the full-stack run below.

### Run the apps directly

```bash
npm install                 # installs all workspaces
npm run build               # builds shared, api, web in order
npm run typecheck           # type-checks all three
npm run test                # vitest suite for the API
npm run smoke               # end-to-end smoke test (stub engine, no secrets)

cp apps/api/.env.example apps/api/.env   # optional; defaults run with zero env
npm run dev:api             # API on http://localhost:4000  (GET /health)
npm run dev:web             # dashboard on http://localhost:5173
```

First boot, step by step:

1. Set `OWNER_EMAIL` and `OWNER_PASSWORD` in the API environment. On first
   boot the owner account is created (the password is stored only as a
   scrypt hash). Without them, no login exists and the API warns about it. In
   a `.env` file, **wrap a password containing `#` in double quotes**
   (`OWNER_PASSWORD="my#pass"`), or everything after the `#` is read as a
   comment. These two variables only create the *first* account: on an existing
   database, changing them does not change the login.
2. Set `JWT_SECRET` to a long random string (at least 32 characters in
   production; boot fails without it when `NODE_ENV=production`).
3. Open the dashboard, log in with the owner credentials, then open
   **Settings** and connect your store, WhatsApp number and AI (below). The
   Dashboard banner shows **Test mode** until a real number is connected,
   **Live** afterwards.
4. Leave `DATABASE_URL` empty for a throwaway in-memory run, or point it at
   PostgreSQL to persist. Migrations apply automatically at boot.

### Connect everything from Settings (no environment variables)

Log in and open **Settings**. Everything applies immediately, no restart, and every
secret is stored encrypted (AES-256-GCM, key derived from `JWT_SECRET`) and never
shown again, only "saved" and its last four characters.

1. **Store.** Paste your store's website address and press **Check store**: the
   tool detects the platform, shows the name, currency, product count and sample
   products, and only then replaces the catalogue when you press **Import
   products**. **Connect another store** is the same box again (importing replaces
   the products, so two stores' prices never mix). **Refresh products** pulls the
   latest prices and stock from the store's admin panel.
2. **WhatsApp number.** Enter the Cloud API access token, Phone number ID and App
   secret (the card lists exactly where to find them in Meta). **Check number**
   asks Meta whether they work; **Save & connect** puts the number live at once and
   **automatically pulls the store's products** so the bot can sell straight away.
   The card then shows the Callback URL and Verify token to paste into Meta's
   webhook settings.
3. **WhatsApp catalogue (optional).** The catalogue customers can browse inside
   WhatsApp. Paste your Meta **Catalog ID**, **Check catalogue**, **Save &
   connect** (it is switched on for your number), then press **Add** or
   **Remove** next to each store product (or **Add all products**). Meta needs a
   photo and a product page address for every item, so a product without a photo
   is shown with the reason instead of an Add button; the page address defaults
   to your store's (`/product/{id}` for a custom store) and can be changed.
   Price, stock and name are re-sent automatically after every product refresh,
   and a product the store stops selling is taken out. It uses the same Meta
   token as the number, which must include the `catalog_management` permission.
   Meta shows new items a few minutes after it accepts them (*Check with Meta*
   re-reads what it holds). A customer sending an order from the WhatsApp cart is
   not turned into an order yet: it appears in the Inbox as an unsupported
   message.
4. **AI assistant.** Paste an OpenAI-compatible API key, **Test connection** (a real
   one-line request), **Save & connect**. Eden AI works as the provider: address
   `https://api.edenai.run/v3`, chat model such as `openai/gpt-4o-mini` (check
   Eden AI's list for current names); voice notes and payment screenshots need a
   provider that also serves speech and image requests, which Test connection
   does not prove.
5. **Replies & orders.** *Review first* (you approve every reply and confirm every
   order) or *Automatic* (the bot replies and confirms the orders its customers
   place in chat). Payments always wait for you.
6. **Business & payments.** Store name, delivery fee, free-delivery limit, how
   strictly payment screenshots are checked.

**Language.** Customers are mostly Pakistani women, so everything the bot says
is **Roman Urdu** (Urdu in English letters): the shopping steps, the order
messages (confirmed, rejected, re-confirm, follow-up), the payment note and the
AI's answers (it switches to simple English only when a customer clearly writes
English). Commands stay English words (`SHOP`, `ADD`, `CHECKOUT`, `CONFIRM`,
`CANCEL`); `haan` / `ji` also confirm an order.

**Open chat.** Every order has an **Open chat** button that jumps to that
customer's conversation in the Inbox, where you can read everything they wrote
and reply.

| Store platform | What it needs | Orders |
| --- | --- | --- |
| Shopify | just the website address (public `/products.json`) | kept in this tool |
| WooCommerce | just the website address (public Store API) | kept in this tool |
| Custom API (your own website) | address + API key; `GET /products`, `POST /orders`, `POST /orders/:id/payment`, optional `GET /orders?ids=` | created in your admin panel when you confirm, statuses read back |

### Orders: who does what

1. A customer finishes checkout in WhatsApp. The order appears on the **Orders**
   page as *Needs confirmation*. **Nothing is sent to your store yet.**
2. You decide, and each choice messages the customer for you (you can edit the
   wording first):
   - **Confirm order**: the order is created in your store's admin panel and
     the customer is told it is confirmed. If the store refuses it (for example
     out of stock) it stays waiting and the reason is shown.
   - **Reject**: the customer is told politely (optionally with your reason);
     the order never reaches the store.
   - **Ask customer to re-confirm** / **Follow up**: a message to the customer;
     the order stays waiting.
   - In *Automatic* mode the assistant confirms a chat order by itself the
     moment the customer finishes checkout. An approved payment confirms its
     order too.
3. From then on **the store's admin panel owns the status**. Mark it shipped,
   delivered or cancelled there; the tool reads it back every minute (or press
   *Refresh*) and the assistant answers "where is my order?" from that status.
   The tool does not let you ship or cancel such an order itself. For stores it
   cannot follow (Shopify, WooCommerce, the built-in test store) you still move
   orders along on the Orders page.

A message to a customer is a normal WhatsApp text, which WhatsApp only delivers
within 24 hours of the customer's last message; if it is refused the order is
still confirmed or rejected and the page says the message was not sent.

Notes:

- A value saved in Settings wins over the same value in the environment;
  **Disconnect** goes back to the environment (or the built-in test engine).
- Rotating `JWT_SECRET` means the saved keys must be entered again.
- Password-protected Shopify stores and WooCommerce stores that disable the
  Store API can't be read. WooCommerce variable products are only offered when
  every variation's price can be read; otherwise they are imported as hidden.
- Because the server fetches whatever store or AI address is entered, private
  addresses (localhost, 10.x, 192.168.x, cloud metadata) are refused in production.
  Set `STORE_ALLOW_PRIVATE_HOSTS=true` to allow them (the default outside production).

### Alternative: environment variables

Everything above can also be set before the server starts (handy for scripted
deploys); Settings values win when both exist.

| Variable | What it is |
| --- | --- |
| `WHATSAPP_TOKEN` | Permanent Cloud API access token |
| `WHATSAPP_PHONE_NUMBER_ID` | The number's Phone Number ID |
| `WHATSAPP_VERIFY_TOKEN` | A token you choose; paste the same value into the Meta webhook settings |
| `WHATSAPP_APP_SECRET` | App secret; webhook signatures are verified against it |
| `WHATSAPP_BUSINESS_ACCOUNT_ID` | Optional, for reference |

With only half the WhatsApp values set, or the Cloud engine missing its
secret/verify token, the API **refuses to start** rather than silently running on
the test engine while you believe it is live.

### Put it online

The tool is one app (API + dashboard on one port) with its own PostgreSQL. See
**docs/DEPLOY.md** for Render (`render.yaml` at the repository root) and any Docker host:

```bash
cp .env.example .env        # OWNER_EMAIL, OWNER_PASSWORD, JWT_SECRET, POSTGRES_PASSWORD
docker compose up -d --build   # app on :4000; put HTTPS in front of it
```

Meta only calls **https** webhooks, so the real WhatsApp connection needs the tool
on a public https address. The Docker image build and `render.yaml` were written
without Docker or a Render account to run them; the single-process server they
start was run and checked directly (`NODE_ENV=production node apps/api/dist/index.js`).

## Configuration

All configuration is environment variables; `apps/api/.env.example` is the
complete annotated list. Groups: server (`PORT`, `NODE_ENV`, `LOG_LEVEL`),
WhatsApp (above), data stores (`DATABASE_URL`, `REDIS_URL`), auth
(`JWT_SECRET`, `OWNER_EMAIL`, `OWNER_PASSWORD`), store (`STORE_API_BASE_URL`,
`STORE_API_KEY`, `STORE_NAME`, `STORE_DELIVERY_FEE`,
`STORE_FREE_DELIVERY_ABOVE`), AI (`AI_PROVIDER_MODE` = `fixture` or `http`,
`AI_API_BASE_URL`, `AI_API_KEY`, model names, payment freshness/tolerance),
and hardening (rate limits, `JSON_BODY_LIMIT`, `MEDIA_MAX_BYTES`,
`SHUTDOWN_TIMEOUT_MS`). Boot validates everything: invalid values are
reported by name and the process exits before serving traffic; degraded but
safe modes (stub engine, fixture store, in-memory repositories in
production) start with loud warnings that also appear in `/ready`.

## Data safety

- Backups: `npm run backup -w @wat/api` with `DATABASE_URL` set writes a
  timestamped gzipped dump to `./backups` (needs `pg_dump`).
- Restore: `npm run restore -w @wat/api -- <file.sql.gz>` (asks for typed
  confirmation; `-- --yes` skips it in automation). See `docs/runbook.md`.
- The payment gate is a hard rule in code: the assistant never creates an
  order from a screenshot by itself; the owner approves or rejects every
  verification, and both decisions are audit-logged.

## Production checklist status

Applied: authentication and authorization (owner login, scrypt, JWT,
default deny), API integration boundaries (WhatsApp Cloud API, store API),
PostgreSQL persistence with migrations, Redis in the stack, WebSockets,
structured logging with secret redaction, rate limiting (login, webhook,
API), security headers, config validation at boot, health/readiness/
metrics/audit endpoints, backup and restore scripts, graceful shutdown,
Docker, CI (GitHub Actions: typecheck, build, unit tests, smoke test,
compose validation), automated tests for the critical paths including an
end-to-end smoke walk of every phase.

Deliberately not applied: load balancing, microservices, Kubernetes and LLM
fine-tuning. Those are for a much larger scale; this tool is one well
structured app that can be split later.

## Phases

1. **Skeleton (done):** repo, Docker, config, health, auth skeleton, CI.
2. **WhatsApp connect (done):** persistence, real owner login, Cloud API
   adapter, webhook receive pipeline, live web inbox. Goes live when the
   owner's Meta credentials are set through the secure route.
3. **Store sync (done):** products, policies, carts, guided checkout,
   orders, PDF invoices.
4. **AI assistant (done):** grounded answers, draft mode first, voice loop,
   photo matching, payment verification with the mandatory human gate.
5. **Hardening (done):** this release. Rate limits, monitoring endpoints,
   audit log, backups, config validation, takeover hard stop, docs.

### Optional same-app OmniSocial inbox (read-only)

Only enable the companion bridge on a deployment and database dedicated to
**one** OmniSocial workspace. The WhatsApp database is not multi-tenant. Do not
reuse or repoint a database to a different workspace or share its service secret.
Set matching server-side values on both services:

- `OMNI_WHATSAPP_SERVICE_KEY`: an independently generated random key (e.g. 64 hex
  characters). Never reuse the owner password/JWT secret or expose it to web code.
- `OMNI_WHATSAPP_WORKSPACE_ID`: the assigned positive numeric workspace ID.
- `OMNI_WHATSAPP_INSTALLATION_ID`: a unique identifier for this deployment.

The bridge requires `Authorization: Bearer …`, `X-Omni-Workspace-Id`, and
`X-Omni-Installation-Id` on each request, and returns no rows without the
configured credentials and exact identity match. Use HTTPS outside local tests.

- `GET /internal/omni-inbox/conversations` returns `{ conversations }` (100 newest).
- `GET /internal/omni-inbox/conversations/:id/messages` returns `{ messages }`
  (100 latest in chronological order).

No phone-number or attachment metadata is returned. Message bodies are plain
text and limited to 4,096 characters; render as text, not HTML. The bridge
does not send, mark read, or alter bot takeover; it does not add browser CORS.
