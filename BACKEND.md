# Optional OmniSocial backend

The browser app runs without this service. Run the Node.js backend for authenticated workspaces, client review links, personal sync, and a deployment that can be configured for publishing providers. The public GitHub Pages app does not run this service.

## Local setup

Requires Node.js 22.5 or later and npm. In the repo:

```sh
cd backend
npm ci
cp .env.example .env
npm start
```

Use `backend/.env.example` as the configuration reference. Keep the secret, provider credentials, recovery configuration, and SQLite database outside published files. Use an explicit persistent database path for production and a strong JWT secret. Configure approved frontend origins and HTTPS before exposing the service. In the browser, enter the trusted URL under **Settings → Server settings**.

- Check the local service at `http://127.0.0.1:3000/health`.
- Run `npm test` from `backend/` to discover all backend tests and exercise local HTTP. If local socket access is blocked, use `npm run test:isolated` for application coverage and report it separately. Neither command verifies real provider delivery. Older reports citing 419 tests are historical; use the [current QA record](QA-JOURNEYS-2026-12-13.md).
- Personal data sync is versioned. If the server copy changes, export a local backup and review the download before replacing browser data. Sync does not automatically merge competing edits.
- Team roles and invitations are described in the [workspace guide](CONNECT-TEAM.md). Read the [optional publishing guide](MCP-CONNECT.md) before adding a provider. The [WhatsApp companion](WHATSAPP-TOOL.md) runs separately.

Before any existing hosted deployment, back up the SQLite database and verify migrations on staging. Configured keys, a passing health check, and isolated test fixtures do not prove live delivery or production readiness.
