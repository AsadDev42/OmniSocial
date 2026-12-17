# OmniSocial revamp: requirements, flows, then screens

Owner direction, 16 December 2026. Baseline: `e627f2a` (13 verified browser slices in the ongoing redesign). Use this as the current release sequence, [full feedback](FEEDBACK.md) for the record, and the [four-tool register](FINAL-FOUR-TOOL-PARITY.md) for the 21 capability tracks. A track can contain many small releases. Landing one does not complete the track.

## Latest owner instruction — December 17

Start from Antigravity’s reconciled `main`. First finish the [ten-competitor inventory and wiring checklist](FEATURE-BUILD-STATUS.md#current-evidence-dec-17-r205-ten-competitor-audit), using Buffer, Typefully, Later, Planable, Pallyy, Metricool, Publer, Postiz, Vista Social and FeedHive. Earlier Hootsuite research is retained as history, not added to this ten-vendor denominator. Map unknown, missing and partly wired behaviors to exact actions, tests and sequential chunks; stop before website or app visuals. Use GPT-6.3 Astra Ultra where selectable. Do not defer to a Dot schedule.

## Decisions

1. **The final logo is locked.** Keep the approved rounded L+dot, both wordmarks, favicon, theme variants and install icons. Do not redraw, recolour or replace them in the app or website. Run `python3 scripts/qa_approved_identity.py` before merging every redesign. The underlying tokens, accessible interaction conventions and the Calendar interior are protected. Rebuilding navigation does not mean rebuilding the Calendar.
2. **Work in order:** verify product jobs, competitor gaps and permissions → ship meaningful feature fixes and their complete journeys → validate a new navigation and deep-link model → redesign tab layouts → redesign the separate multi-page marketing site. Requirements/flow work can run in parallel; a visual refresh cannot close a broken journey.
3. **Product truth:** no invented data, no guessed identity, no fake connected/published states. Explicit fallback for unlinked providers. No actual messages, posts or spend during QA. Preserve the 19 requested platform types, free-first policy and client privacy. Keep voice/audio generation paused.
4. **Browser vs hosted:** public Pages release is a real local-mode app, not hosted production certification. Local browser fixtures, production-mode loopback, staging, and real provider tests are different tiers. A disconnected/new hosted user needs a clear next step instead of fake content; Personal mode remains a useful optional route.
5. **Evidence:** preserve dated source links, exact account/workspace scope, empty states and user-owned test data; no competitor scraping or estimates about privately held data. For paid or partner-only features, record the entitlement and the free/manual path, then explicitly leave equivalent hosted capability open.

## A–Z release sequence

| Gate | What is built or reviewed | Acceptance before advancing |
|---|---|---|
| 1. Competitor requirements and basic-missing | Map Buffer, Later, Hootsuite and Metricool to operator jobs. Keep other owner requirements such as GoHighLevel-like funnels, campaign controls and WhatsApp alongside the four-tool matrix, not hidden inside it. | Every tracked capability has an owner entry point, real prerequisite, exact missing step, test and truthful scope. No design makeover as a substitute. |
| 2. Entry, accounts and roles | Sign-up or Personal mode → explain locks → connect with provider OAuth → choose exact account → optional Team invite. Account lifecycle remains in Accounts. | First-time user completes the supported path with no demo identities. Reconnect affects only the exact account. Team editor/approver/viewer and guest client boundaries work on the API, not merely in the UI. |
| 3. Compose, media, approvals and delivery | Compose → attach original or supported reference → per-platform preview/variant → timezone and suggested time → Queue/Calendar → review/guest approval → explicit publish/manual handoff → receipt or failure. | Calendar and Queue show the same saved record after reload. Missing attachment, revoked approval, disconnected destination, DST and uncertain delivery fail clearly. A manual handoff never becomes automatic published status. |
| 4. Messages and WhatsApp | Inbox → choose account/platform → assign/open thread → reply or explain why not → verify receipt → close or follow up. WhatsApp automation has an explicit setup and pause home; human takeover wins. | Unknown, expired or wrong-account state cannot look ready. Real IG/Facebook/WhatsApp receipts and role checks need an authorized staging setup. No paid send or outsider outreach during review. |
| 5. Understand results | Analytics → authorized account and date range → sourced metrics and an export. Competitors → dated public evidence, not inferred reach → suggested action → unscheduled draft. | Two accounts and two workspaces never cross data. Missing metrics show missing, not zero. Compare values against known provider or manual evidence. |
| 6. Growth and site jobs | Contacts/outreach → consent and opt-out → campaign draft → approval before spend/send; Sites & Funnels → preview → honest form check → export/host explicitly. | Local simulations cannot change contacts, contact a provider or spend. No hosted funnel, delivery, attribution or ad claim until independently verified. |
| 7. Navigation, then tab interiors | Once flows above define their canonical action homes, rebuild desktop/sidebar, mobile and command/search destinations; then polish workflow order and component consistency. | Return, reload, aliases, keyboard/focus, keyboard-safe controls, locked workspaces and unsaved state checked. Calendar's existing layout stays. Each primary action has one owner; links may point to it. |
| 8. Website redesign and QA | Redesign the separate English public site around the actual jobs and real screenshots. The latest master specification keeps in-app localization separate from English marketing. Do not partially change the established language as incidental polish; ship a scoped localization pass. No invented metrics, reviews or features. | Keep logo/favicons, pages and redirects; verify 320/390/1440, accessibility, SEO/404, onboarding link and evidence. Finish product, logic, journeys and technical QA separately before whole-product readiness. |

## Release evidence

For every chunk: scope → OpenSpec acceptance → product journey and technical checks → targeted neighbouring regression → review exact commit → public browser check if it is released. A fixture is never a real provider receipt. Keep [Workflows](FLOWS.md), [Build Plan](BUILD-PLAN.md), [Feedback](FEEDBACK.md), [Progress](PROGRESS.md) and [QA](QA.md) together. Use GPT-6.3 Astra with extra-high reasoning for coding and review work when a model can be selected, as requested; model selection for the main Dot conversation is separate.


## Four-tool evidence and order of the next fixes

- [Buffer and Later source review](REVAMP-BUFFER-LATER.md): exact supported channels/formats, scheduling and visual planner, reviews, reporting, media, and the difference between a draft reorder and delivery. Keep Personal weekday settings already released in #25; do not rebuild them.
- [Hootsuite and Metricool source review](REVAMP-HOOTSUITE-METRICOOL.md): per-plan and per-network availability, shared Inbox, paid automation and reporting. Fix false WhatsApp window/quota guidance ahead of UI restructuring; real team replies need separate staging evidence.
- Canonical Inbox navigation is a subsequent job (desktop, mobile, search, direct link, Back and reload) and must not pretend to unify providers before the connection and receipt gates. Preserve manual records and a distinct live WhatsApp route until the union is verified.

For the detailed path from first account to first reply, use the [owner flow blueprint](OWNER-FLOW-BLUEPRINT.md): route compatibility, one home per action, ten actor journeys, and the reproduced Inbox navigation issue. The first navigation increment follows the feature fixes below. The current menu remains untouched by the requirements pass.
