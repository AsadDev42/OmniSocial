# WhatsApp automation tool

OmniSocial comes with a `whatsapp-tool/` folder. It is a separately running tool
(with its own `package.json`, its own build and tests) that runs a business WhatsApp number through the official
Meta Cloud API. It was taken from the Candy store project and adjusted for OmniSocial.

## What is inside OmniSocial

- The tool has a **WhatsApp** section (in the sidebar, Ctrl K, and the mobile "More" sheet).
- It remembers the tool's address (default `http://localhost:4000`) and reads `GET /ready` to
  tell you: whether it is running, whether it is in Test mode or Live, and what the database is like.
- The "Open dashboard" button opens the tool's own dashboard.
- OmniSocial keeps none of the tool's data. Chats, orders and settings stay only in the WhatsApp
  tool's own database.

## Steps to run it

```bash
cd whatsapp-tool
npm install
npm run build
cp apps/api/.env.example apps/api/.env   # fill in OWNER_EMAIL, OWNER_PASSWORD, JWT_SECRET
npm start                                # dashboard: http://localhost:4000
```

Write a password that contains `#` inside double quotes in `.env`. Without a database the tool
runs in memory (data is lost on restart). For real use, set `DATABASE_URL`.

## Test mode and Live mode

Until Meta credentials are set, the tool runs in **Test mode**: the whole app works
but no real message is sent. In the dashboard Settings, connect the number (Phone number ID,
access token, app secret), then put the dashboard's Callback URL and Verify token
in Meta's webhook. The full steps are in `whatsapp-tool/README.md` and `whatsapp-tool/docs/DEPLOY.md`.

## Showing status from hosted OmniSocial

A browser only lets you read cross-origin what the server allows. The tool gives CORS only on `GET /health` and
`GET /ready` (these have no token or customer data), and only for localhost or an origin listed in
`STATUS_CORS_ORIGINS`. Write the address of the hosted OmniSocial there, for example
`STATUS_CORS_ORIGINS=https://asaddev42.github.io`. Login, inbox, orders and settings have no CORS.

## What this is not

- It does not run on GitHub Pages. Pages only shows OmniSocial's static tool; the WhatsApp tool
  needs a Node server (your own computer, a VPS, Docker, or Prisma Compute/Render).
- The store connection is optional. Without a store the tool shows test products.
- `render.yaml` is not in this repo (it was at the root of the Candy store repo). To run on Render,
  make a Docker web service from `whatsapp-tool/Dockerfile`.

## Tests

```bash
cd whatsapp-tool
npm run typecheck
npm test        # 198 tests
npm run smoke   # end-to-end, test mode, no secrets
```
