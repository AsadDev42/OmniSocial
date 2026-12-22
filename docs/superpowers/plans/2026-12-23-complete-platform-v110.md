# v110: complete platform

Date: 2026-12-23. Branch: `feat/basics-v110`. Owner prompts: [FEEDBACK.md](../../product/FEEDBACK.md), Dec 23 (v110).

## Goal
Every feature can be used from start to finish. Nothing basic is missing, pages agree with each other, and the app looks finished.

## How the work is split
A shared base comes first: `post-parts.js` lets a feature add its own field to a post (`post.dm`, `post.files`) while `app.js` keeps, saves and restores it. Then each area is built in its own copy of the code, joined, and checked again as a whole.

| Area | Main files |
|---|---|
| Comment to DM on posts | `comment-dm.js`, `comment-dm.css` |
| Comment to DM in Comments, Reply with AI in Messages and Comments | `comment-dm-inbox.js`, `reply-ai.js` |
| Comment to DM on the server | `backend/src/automations-engine.js`, post and publish code |
| Photos and videos, Write a post, backup | `omni-media.js`, `omni-media.css` |
| Page editor and export | `sites-funnels.js` |
| Funnel flow and ready-made funnels | `funnel-flow.js`, `funnel-templates.js` |
| Ads & Campaigns | `campaigns-ai.js` |
| Outreach and Contacts | `app.js`, `contacts-crm.js` |
| Analytics | `app.js`, `modules.css` |
| Queue, Calendar, dragging | `app.js` |
| Assistant, search, Competitors, Accounts | `app.js` |
| Settings and Team | `settings-tabs.js`, `settings-tabs.css` |
| Several workspaces | `workspaces.js`, `workspaces.css` |
| WhatsApp | `whatsapp-inbox.js` |
| Library | `app.js` |
| Notifications, numbers in sync | `app.js` |
| Connect accounts | `app.js`, `backend/src/connect-*.js` |
| First start, phone menu | `app.js`, `demo-data.js` |
| Look | `premium.css` |
| Motion | `motion.js`, `motion.css` |

## Rules that do not change
- Today keeps its layout and look. The logo and the Calendar layout stay.
- Messages, Comments and WhatsApp stay three pages.
- Nothing says "sent", "posted" or "connected" unless it happened.
- Saved data from v109 opens unchanged.

## Done when
1. Every owner prompt above is checked in a real browser on desktop and phone, in light and dark.
2. The backend tests show no failure that `main` does not have.
3. Data of two workspaces never mixes.
4. The owner has seen the result and agrees before it goes live.
