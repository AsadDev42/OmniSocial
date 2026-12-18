# Canonical workspace actions

Baseline r335. The owner asks to reduce repeated controls and fix misplaced actions. Preserve shadcn/ui, logo, Calendar, existing offline behavior, provider gates, and account/data ownership.

- **Compose and Library:** Library owns caption templates; Compose may link to precisely that list while retaining local draft identity, scheduling and role scope. Keep bulk paste distinct from CSV and disclose it only when needed. Test composed caption after using a template and keyboard navigation to bulk paste.
- **Conversations:** Inbox and Comments remain separate, WhatsApp retains its real reader/reply boundaries, and contextual WhatsApp access stays with the matching source. Remove unrelated general-purpose links from the bottom of Inbox and Outreach instead of cloning the sidebar. Verify discoverability and roundtrip.
- **Settings and Search:** Sync recovery directs to the existing personal backup export, not a second action. The global posting-time search opens actual guidance after r335 made it a disclosure. Verify keyboard focus and actual download only when Export backup is chosen.

Use isolated fixtures. No writes to provider accounts, no outbound messages, no storage or permissions change.

## Owner follow-up: fewer sidebar entries and less boxed UI

Group Campaigns & AI and Sites & Funnels inside **More tools** in the desktop rail. Do not merge their data or routes; an active nested page opens the group, and mobile navigation, keyboard, search and direct links remain intact. Flatten Library list rows with dividers only; keep field and button boundaries, and check narrow rows do not clip actions.
