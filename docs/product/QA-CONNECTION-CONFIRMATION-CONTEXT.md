# Connection confirmation stays with the intended account

Dec 18, 2026. Scope: standard provider setup from Connections, not direct OAuth.

## Product QA
- On the previous build a successful HTTP response carrying a still-pending account showed “The provider confirmed it” while the row remained not connected.
- Chromium at 320, 390 and 1440 px: pending status, wrong account, wrong workspace, wrong connection ID and wrong provider do not show success. A start response for the wrong workspace does not open verification.
- Changing screens during confirmation leaves the verification request count unchanged. The same account can be retried from Connections; a matching connected record shows success and remains visible after reload.
- Existing account roles, setup link focus and cancel, manual-only rows and direct-provider paths remain separate.

## Evidence limits
The browser uses a simulated provider and server responses. This does not demonstrate a real account connection, publishing, or live WhatsApp delivery.
