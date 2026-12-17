## ADDED Requirements

### Requirement: Single-home navigation and zero duplicate workflow controls
The OmniSocial workspace SHALL enforce the locked navigation map and one-job-per-screen rules in `FLOW-MAP.md` so primary destinations remain reachable in 1 click on desktop (and 1–2 clicks on mobile), Overview does not clone sidebar navigation, duplicate workflow controls are consolidated to one canonical home, and unused legacy `ACTIONS` registry keys are removed without breaking `#s-calendar`, approved brand assets, or the `70,000`-byte `index.html` LF budget.

#### Scenario: Navigating core sections on desktop and mobile
- **WHEN** a user opens Overview, Compose, Queue, Calendar, Library, Inbox, WhatsApp, Outreach, Contacts, Analytics, Competitors, Campaigns & AI, Sites & Funnels, Accounts, Team, or Settings
- **THEN** each destination activates its dedicated section with an active navigation indicator, clear heading, and working return path, and Overview does not render a duplicate 5-button navigation card

#### Scenario: Consolidating duplicate AI DM simulators and legacy UTM tools
- **WHEN** a user opens Campaigns & AI → AI DM or Compose caption tools
- **THEN** Campaigns & AI renders one unified AI DM flow simulator (including quick-test presets) instead of two stacked simulators, and Compose provides one live-preview UTM builder

#### Scenario: Accessing `#connect` deep-links after Accounts unification
- **WHEN** a user navigates directly to `#connect` or clicks a connection shortcut from Accounts, Onboarding, or Analytics
- **THEN** the workspace lands cleanly on the unified Accounts & Connections flow without broken references or dead buttons

### Requirement: Four mandatory UI states across every workspace screen and dynamic module
Every OmniSocial workspace section and dynamically loaded frontend module (`whatsapp-inbox.js`, `contacts-crm.js`, `sites-funnels.js`, `campaigns-ai.js`, `channel-connect.js`, `composer-rich.js`, `agents-hub.js`, `automations-ui.js`, and core `app.js` async panels) SHALL expose explicit Empty, Loading (`aria-busy`), Error (`role="alert"` with recovery CTA), and Data states under strict CSP.

#### Scenario: Rendering an empty module or section
- **WHEN** a user opens WhatsApp, Contacts, Sites, Campaigns, Agents Hub, or Automations with zero saved records
- **THEN** the screen displays a clear `.empty` message and next-step CTA instead of a blank container

#### Scenario: Recovering from an async or storage error
- **WHEN** a server fetch, sync, or local storage operation fails in a workspace screen or dynamic module
- **THEN** the screen clears `aria-busy`, renders a plain-English `role="alert"` error message with a recovery/retry action, and preserves previously saved data

### Requirement: Incremental end-to-end wiring of Phase 3–6 backend routes and frontend modules
Archived Phase 3–6 capabilities (Media Studio & Storage, Native OAuth Channels/Plugs/Live Analytics, Multi-Agent AI Studio/Copilot, and Enterprise SSO/Notifications/Billing/i18n-RTL) SHALL be mounted into `backend/src/app.js` and loaded via same-origin module loaders and `sw.js` precache incrementally, with every mounted slice passing both its phase tests and the full workspace regression gate while keeping Voice & Audio paused/opt-in.

#### Scenario: Mounting Phase 3–6 backend routes in Express app
- **WHEN** `createApp()` initializes the OmniSocial backend server
- **THEN** the verified Phase 3–6 route modules are mounted with proper auth/CSRF/rate-limit guards, respond cleanly to integration requests, and do not regress any existing API route or test
