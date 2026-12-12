# WhatsApp companion

OmniSocial ships with a separate Node.js app in `whatsapp-tool/`. It uses the Meta WhatsApp Cloud API. The OmniSocial website does not host that server.

## Check the service from OmniSocial

Open **WhatsApp** from the sidebar or search. Enter the service base URL, including its path if it is deployed under one (for example, `https://example.com/companion`). Local development uses `http://localhost:4000` by default. Use **Save and check**. Clear the field and save to restore the default.

OmniSocial reads only `GET /ready`. The panel can tell you whether the companion is reachable, whether its storage is ready, and whether Meta Cloud API settings are present. It does not verify the WhatsApp number, delivery, or the reply approval setting. Open the companion dashboard to review that setting and manage chats, orders, and credentials. OmniSocial does not store the companion's chats, orders, or credentials.

## Run the companion

```bash
cd whatsapp-tool
npm ci
npm run build
cp apps/api/.env.example apps/api/.env
npm start
```

Set `OWNER_EMAIL`, `OWNER_PASSWORD`, and `JWT_SECRET` in the server's environment. Quote passwords containing `#` in the environment file. Configure `DATABASE_URL` for persistent storage; the in-memory storage resets when the service restarts.

In test mode the companion does not send live messages. To use a live number, follow [the companion setup](whatsapp-tool/README.md) and [deployment guide](whatsapp-tool/docs/DEPLOY.md) to configure Meta Cloud API credentials and webhooks. WhatsApp Web QR pairing is not supported. A store connection is optional, and a fixture store shows sample products. Check whether replies require approval before taking the service live.

If OmniSocial and the companion use different origins, configure `STATUS_CORS_ORIGINS` on the companion with the OmniSocial origin, such as `https://asaddev42.github.io`. The status CORS allowance is for `GET /health` and `GET /ready`, not the inbox, settings, or login.

## Local checks

```bash
cd whatsapp-tool
npm run typecheck
npm test
npm run smoke
```

The smoke check runs in test mode; it does not prove production delivery.
