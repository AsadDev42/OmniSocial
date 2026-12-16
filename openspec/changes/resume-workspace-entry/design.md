## Context
The local planner does not require an account. A user choosing server access needs a trusted backend URL before entering credentials. Sign-in alone never verifies a publishing channel. WhatsApp uses its own access check, and existing invitation review takes priority.

## Goals / Non-Goals
Keep both paths visible, preserve the destination through reload, avoid duplicate forms and send nothing. No changes to role checks, auth contracts, calendar design, data retention, copy localization or service integrations.

## Decisions
Use validated section keys on the Settings and Connections history entries. Do not accept redirect URLs, copy raw hashes, or store personal identifiers. A user opening Settings directly still gets Settings. Keep connection preferences optional. Continue is an explicit navigation action, not a provider request.

UI/UX Pro Max: deep links, keyboard order and visible focus support the decision to put both choices before help text, retain hash navigation and use the existing token-based controls. Retain the approved type, accent and theme.

## Risks / Trade-offs
A copied Settings URL is not a return token; it deliberately opens regular Settings. Connection status comes from the current workspace response only. Test blocked browser storage, a pending/failed load, auth retry, invitations, WhatsApp and ordinary deep links. Roll back by reverting the UI changes; older routers ignore this non-sensitive history property.
