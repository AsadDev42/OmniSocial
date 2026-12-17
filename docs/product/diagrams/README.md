# OmniSocial Architecture & Flow Diagrams

Editable native `.drawio` diagrams generated with Draw.io MCP and synced against the live codebase (`backend/src/db.js`, `website/index.html`, `index.html`, `sw.js`, and `DESIGN-SYSTEM.md`).

| Diagram | File | Covers |
| --- | --- | --- |
| End-to-End User Flows & Route Map | [`user-flows.drawio`](user-flows.drawio) | Public website + Three.js 3D Stage & reduced-motion fallback → Trial draft → Entry gate (Local Browser vs. Server Workspace) → Compose, Queue, Calendar, Inbox/CRM/WhatsApp, Growth → Manual Handoff vs. Scheduled Dispatch & explicit failure states |
| Technical Architecture & Strict-CSP Pipeline | [`technical-architecture.drawio`](technical-architecture.drawio) | Build-time `tools/ui` (`shadcn.css`) + Three.js tree-shaken local bundle (`website/three-stage.js`) + Spec-Kit/OpenSpec/Superpowers workflow → Strict-CSP browser surfaces & `sw.js` → Express API, Scheduler/Direct Publishers, SQLite WAL, WhatsApp Companion (`v26.0`), and Local MCP |
| SQLite Database ER Schema | [`database-er.drawio`](database-er.drawio) | All 25 verified persistent SQLite tables (schema `v30` / `PRAGMA user_version = 30`) and foreign-key relations extracted directly from `backend/src/db.js` (`users`, `workspaces`, `workspace_members`, `social_connections`, `channel_publishing`, `posts` incl. `youtube_title`/`recycle_until`, `post_carousel_references`, `post_carousel_originals`, `publish_queue`, `retired_channel_slots`, `share_links` incl. `review_binding`/`review_scope`, `share_comments`, `accounts`, `outreach`, `outreach_opt_outs`, `stats`, `library_items`, `bio_links`, `inbox_messages`, `whatsapp_team_notes`, `whatsapp_thread_meta`, `audit_log`, `test_checkout`, `idempotency_keys`, `rate_limits`) |

Open any `.drawio` file directly in [draw.io / diagrams.net](https://app.diagrams.net/) or with the VS Code **Draw.io Integration** (`hediet.vscode-drawio`) extension to drag, edit, or export PNG/SVG/PDF.
