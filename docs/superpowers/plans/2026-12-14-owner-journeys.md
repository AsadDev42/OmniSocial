# OmniSocial owner journeys

Test from a clean browser and as a distinct workspace teammate. The product outcome is the gate; backend and layout checks are separate evidence.

1. Accounts and Compose: select saved accounts across channels; find and use upload; inspect each destination's preview; schedule or save; reopen the same record.
2. Planner and delivery: Queue, Calendar and approvals must use the same record. Verify per-destination Ready/Published, partial failures, reconnect and retry without treating provider uncertainty as success.
3. Analytics: select exact account and range, confirm the data source, verify the same saved figures after reload and on export. Missing history is not zero.
4. Team: invite, accept in another browser, assign, review, and prove a disallowed role cannot perform the action; distinguish a local contact from a teammate.
5. WhatsApp: connect, receive an inbound message, assign it, reply in its thread, track delivery and hand off automation. Verify workspace scoping; no real recipient involved in local QA.
6. Shared UI: inventory each route, test basic discoverability and states, then fix primitives. First regression: native dropdowns across routes with a reserved value area and inset arrow; test mouse/keyboard, themes and forced colors.
7. Close with an independent rejection review. Keep live, local, fixture-only, blocked, and not run distinct. Ship no unrelated marketing or logo changes.

### Account picker implementation chunk

1. Change the browser account lifecycle test to require a blank native platform select from Accounts; reproduce the baseline failure before changing the dialog.
2. In `index.html` and `app.js`, extend the native prompt with a select populated by the existing platform definitions. Only the Add account action uses it. Do not modify registration or provider state.
3. Update existing account browser fixtures to choose a value instead of entering free text. Check cancel/no-op, invalid empty state, local registration, exact selection and draft survival.
