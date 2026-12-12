# Architecture

A modular monolith: one API process with strict module boundaries, one React
dashboard, PostgreSQL for durable data and Redis for sessions, cache and
queues. It can be split into services later if usage grows; nothing in the
module layout blocks that.

## Modules (apps/api/src)

| Module | Responsibility |
|---|---|
| `config` | Environment-only configuration, lazy Postgres and Redis clients. |
| `health` | `GET /health` liveness endpoint. No external dependencies. |
| `auth` | Owner login (scrypt password hashes in the users table), JWT issuing and verification, route guard (default deny), owner seeding from the environment. |
| `db` | Repository interfaces (users, contacts, conversations, messages) with PostgreSQL and in-memory implementations; the migration runner. |
| `whatsapp` | The engine adapter interface plus the official Cloud API adapter, the stub engine, webhook routes and the shared webhook payload parser. All sending and receiving goes through the interface. |
| `inbox` | The message pipeline: persists inbound messages and status updates, sends owner replies through the adapter, broadcasts live events, and serves the owner inbox API. |
| `store` | The store backend client (fixture or HTTP) plus the Phase 3 store: catalogue sync into local products, persisted carts, the guided checkout state machine, local orders with fulfilment and payment marking, and PDF invoices. Owner routes under `/store`. |
| `ai` | Customer assistant interface: draft replies, voice transcription, photo product matching, payment screenshot reading. |
| `queue` | Background job queue interface (in-memory stub now, Redis/BullMQ next). |
| `ws` | Event hub plus WebSocket server pushing live events to the dashboard. |

## Data flow for an inbound customer message (Phase 2, live)

1. Meta posts the message to `POST /webhooks/whatsapp`.
2. The API verifies the signature and the adapter parses the payload into
   normalised message and status events (one shared parser for all engines).
3. The inbox service upserts the contact and conversation, stores the
   message (deduplicated by engine message id, so a Meta retry after a 500
   never doubles a message or an unread count), updates unread state and
   broadcasts WebSocket events so the owner's inbox updates live.
4. The owner replies from the dashboard; the reply is sent through the
   adapter, stored with its engine id, and delivery status webhooks move it
   sent, delivered, read.
5. Phase 4 adds the AI step between 3 and 4: the assistant drafts a reply
   from store data only; approved question types may auto send, anything
   uncertain is handed to the owner.

## Guided checkout flow (Phase 3, live)

Stored inbound text is also handed to the checkout state machine (an inbox
hook; hook failures are logged, never fail the webhook). A customer typing
SHOP starts a persisted session: browsing -> product -> cart_review ->
details_name -> details_address -> confirm -> done. Prompts are numbered
text menus (the adapter sends text; button/list replies are normalised to
text by the webhook parser). Every price comes from the local synced
catalogue or the persisted cart, and confirming creates a local order priced
from the catalogue, mirrors it into the store backend, and clears the cart.
Sessions and carts live in the repositories, so the flow survives restarts.

## Payment flow (target, Phase 3 and 4)

Customer sends a payment screenshot. The assistant reads amount and time
(OCR), the store module checks for an existing online order by this customer,
and the payment is matched against it. Direct WhatsApp payments with no store
order are checked for freshness and amount, then an order is created in the
store backend through the store API. Uncertain cases always go to the owner.

## Security notes

- Official Meta Cloud API only for the live number. No unofficial libraries.
- Secrets exist only as server environment variables. Nothing secret is ever
  committed, and `.env` is git-ignored.
- Webhook payloads are signature verified before any processing.
- Dashboard routes are JWT guarded, owner only, default deny.
