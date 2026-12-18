# Build plan: requirements before screens

## Everyday navigation

For long forms, expose the frequent destinations early. Verify each shortcut at phone and desktop widths with [the screen checklist](EVERYDAY-UX.md).

This plan reconciles the owner's OmniSocial feedback with the current app, not with marketing claims or the number of automated tests. Start with [Owner feedback](FEEDBACK.md), [Requirements](REQUIREMENTS.md), [Flows](FLOWS.md), and [Product QA evidence](QA.md). This plan is the order of work. Actual status belongs in [Progress](PROGRESS.md).

## What the product has to let someone do

A creator should be able to connect an account once, select the exact destinations, add media, preview each result, get approval when needed, publish without duplicates, and see what happened. An owner should be able to invite staff, see what they can access, and have a teammate reply to a customer from the workspace. An operator should be able to learn from real results, decide what to try next, and eventually run connected marketing campaigns. Each job needs a visible starting action and a result the user can verify after reload or in another session.

## Work in this order

| Slice | Starting action → outcome | What still has to be proven |
|---|---|---|
| Accounts and publishing | Add account → connect or use a clearly labelled manual route → New post → Upload media → exact previews → review → same item in Planner → delivery status. | Local media (IndexedDB/OPFS up to 100 MB, 10-slide Carousel, IG 3×3 Grid), `index.html:7` CSP `blob:`/`https:` support, `sw.js` `omnisocial-v41-r49`, Quick Add Account cleanup, standalone Tier-1 `$0` direct adapters (`backend/src/direct-publishers.js`: Bluesky/Mastodon/Telegram/Discord; `15/15` unit tests), and `db.js` shadow-column portability groundwork (`SHADOW_NORM_SPEC`) are on disk. Still to prove: final Wave-2/Wave-3 runtime + browser Product QA, dynamic 19-platform caption variants (`#p-variants-extra`), wiring `direct-publishers.js` into `scheduler.js`, durable hosted multi-asset Carousel storage, live hosted OAuth/reconnect, and real delivery (FB Groups & X remain honest Manual/BYO-Key). A Reel format check is not real provider verification, and Ready does not mean Published. |
| Team and shared WhatsApp | Invite → join with the intended email → receive a real customer message → assign → respond → see a receipt in the same thread. | Companion `v26.0` + `POST /reply` & `/takeover` (`205/205` Vitest + `0`-error typecheck), backend `/takeover` `botMuted` forwarding + updated `platform-modules.test.js:466` assertion, Inbox 24h CSW/1,000-msg meter/triage/Saved Replies/whisper notes, and Contacts 5-col Kanban/deal values/UTM/CSV are on disk. Still to prove: final Wave-2/Wave-3 full runtime + browser Product QA, real loopback integration test booting `backend/` + `whatsapp-tool/` together (no mocked `fetchImpl`), closed-registration onboarding, and live staging verification on a Meta test number with authorized/unauthorized roles and transport receipts. |
| Analytics and competitors | Choose exact account and date range → see source and last refresh → compare → export or turn a finding into a draft. | `#competitors` ToS-compliant public API connector cards, optional Bluesky public lookup, editable content pillars/hook notes, and RFC-4180 CSV export (`—` preserved for missing metrics, never `0`) are on disk, with the Dec 15 **"You vs. Competitors — Improvement Playbook"** Plus Feature in the Wave-3 batch (final Wave-2/Wave-3 browser Product QA pending). Still to prove: hosted DB tables/sync for growth modules, Analytics source isolation + mobile 390px verification, sync/manual coexistence, and live provider QA. |
| Website and funnels | Create a page or step → preview → submit a test lead → publish a version → roll back if needed. | `#sites` 1-click Link-in-Bio (`sm-bio`), Funnel Step A/B variants, working exported HTML `<form>` actions (`formAction`), sandboxed custom-code preview, and version rollback are on disk (final Wave-2/Wave-3 browser Product QA pending). Still to prove: hosted persistence/sync, custom domain DNS path, and full browser verification. Keep the public OmniSocial marketing site copy and layout unchanged unless the owner approves changes (final theme-aware logo and favicons synced per owner request). |
| Campaigns, ads and AI DMs | Draft → see destination, copy, consent and budget → approve → launch or hand off → verify outcome. | `#campaigns` draft-first Visual Comment-to-DM Flow Builder, multi-turn simulator, optional local-only AI drafting (built-in rules and loopback Ollama; hosted engine setup remains open), and mandatory owner spend-cap gate are on disk (final Wave-2/Wave-3 browser Product QA pending). Still to prove: hosted persistence, real ad-provider readiness, spend controls, audit trail, and live opt-out/escalation verification with zero spend or outreach during QA. |
| Voice and creative audio | Still on hold per the Dec 14 owner decision. | Pending the owner's `/grill-me` confirmation on whether to unpause a local `$0` Voice Lab. Do not select or connect a paid model or ship audio code until approved; ElevenLabs remains an illustrative example only, not a provider commitment. |

## Before design, and before a release

1. Read the relevant feedback and compare the existing UI, actual data paths, and competitor practices. Record what exists, what is incomplete, and where the first user gets stuck. Reuse the existing [competitor evidence](COMPETITORS.md) and verify new claims against primary sources.
2. Write the flow by role, including entry point, data owner, permissions, error/recovery paths and the outcome that proves the job is complete. Write the OpenSpec change and preserve documented invariants; do not alter APIs or storage by implication.
3. Only then design the needed screens. Use shared tokens, predictable controls and plain copy in the designated language for that surface. Use Bento for a scannable Overview, not for sequential work. Keep purple as an accent, preserve routes and features, and avoid invented data or decorative statuses.
4. Follow the owner's **Two-Layer QA standard**: run **Product QA** first from real UI entry points and buttons (checking missing actions like Upload media, save/reload persistence, and real outcomes), then run **Technical QA** separately for design craft, code quality, strict CSP, contracts, security, accessibility, keyboard, and mobile/desktop layouts. Label synthetic and provider-backed results separately.
5. For each completed release slice, require an independent rejection review with real evidence. Use owner, operator, creator, investor and failure-seeking perspectives across the review program. Track new passes separately from older runs; never use historical counts or automated scripts as newly completed independent passes.
6. Update the [feedback log](FEEDBACK.md), [progress](PROGRESS.md), and [QA evidence](QA.md) together. No production-ready sign-off without authorized hosted evidence for the provider and workflows being released.

### Shared WhatsApp next gate

The backend write routes (`POST /assign`, `/takeover` forwarding `botMuted`, and `/reply` for text/template), the updated `/takeover` assertion in `backend/test/platform-modules.test.js:466`, and the companion `v26.0` bridge (`POST /internal/omni-inbox/conversations/:id/reply` and `/takeover`) are on disk, with companion tests (`205/205` Vitest) and `typecheck` (`0` errors) passing. The next release gates are: (1) execute the full Wave-2/Wave-3 backend Node suite plus a real loopback integration test booting both `backend/` and `whatsapp-tool/` together without mocked `fetchImpl` (verifying reply receipts, `botMuted` persistence, and role guards), (2) complete the final Wave-2/Wave-3 browser Product QA pass on the customer reply window and local preview count, triage bar, Saved Replies, and whisper notes, and (3) test authorized and unauthorized team members against a real Meta Cloud API staging number before claiming production readiness.

## 2026-12-15 — navigation and flow review

- [x] Verify new-browser entry, local planner, 19 channel preferences and caption hint on reload.
- [x] Separate Settings from Library, remove duplicated utilities, preserve Calendar interior and test mobile Back and reload.
- [x] Verify draft to queue to existing Calendar and back, including edit and data persistence.
- [ ] Verify invite, account switching, connection expiry, restricted destinations and server/provider handoffs.
- [ ] Continue remaining module interiors, parity checks, website, sequential QA and release evidence. Keep review status open until these pass.
Dec 15. Isolated connection lifecycle verified with a fixture. Still required: hosted verification, multiple providers, workspace isolation, role-specific availability, expiry and queue transitions outside Compose.
Dec 15. Individual and bulk Queue promotion with a simulated provider passed. Test team decisions under multiple roles and real provider delivery separately.
Dec 15. Verified Team invitation return and the Owner, Editor, Viewer and Admin control matrix in isolated Chrome sessions. Next verify a shared post through editor submission, owner review and reload.
Dec 15. Verified two-session team review, return for changes, resubmission and approval. Remaining review coverage includes public client links, expiry, revocation and provider delivery.
Dec 15. Three-session feedback, approval, revoke and expiry verified in the isolated app. Recheck deployed anonymous links with the actual public host and server configuration before launch.

### Dec 15 continuation from PR #5
Verified the four bounded follow-ups in Analytics/navigation, Contacts, local WhatsApp and anonymous client review. Do not reopen the approved Calendar layout. Keep the full owner/team and deployment/provider acceptance gates separate. Continue with remaining Analytics hosted refresh evidence, Unified Inbox delivery and CRM sync, registered-user server flow gates, module-interior checks, and website/release QA. No overall approval or live provider test in this pass.

### Dec 15 next local module gate
Complete proven local Library reuse, Manual Inbox closed/reopen, draft-only model boundaries, and Sites version recovery before expanding provider integrations. Next independent gates: durable backup/restore and cross-device media, source-backed analytics and competitor data, hosted unified Inbox and lead delivery, server-side cloud drafting, and public website/product acceptance. Leave Calendar unchanged.

### Dec 15 boundary continuation
Settings backup, Competitors handoff, separately authorized WhatsApp control, and the public Platforms reference are the current draft scope. The website still needs Compare and any remaining required public pages. Keep real Meta/provider delivery, hosted persistence and product UAT explicitly open. An exact companion acknowledgement in a local fixture is not a live WhatsApp receipt.

### Dec 15 comparison and evidence follow-up
The Compare route and Overview account provenance close these scoped checks only. The public build can be released at the owner's direction as a verified browser preview; no live provider, connected inbox, paid action, or full-product release sign-off is inferred. Remaining modules, real staging credentials and the final UAT matrix stay separate.

### Dec 15 after PR #5
The scoped completion package adds precise provider account selection, WhatsApp receipt truth, explicit local MCP account selection, and MCP/Changelog marketing pages. Hosted deployment of the Node scheduler and companion remains a separate coordinated step. Finish the real staging account checks, signed-in unified Meta inbox, hosted carousel persistence, language rollout, and complete product acceptance before declaring the entire platform done.

## Release slice after verified delivery

Check clean-browser Accounts → Compose → add → reload; manual Inbox → WhatsApp → back; and rejection of incomplete Carousel media before delivery. Preserve previous account lists, Calendar, the existing theme, and draft media. Remaining chunks: hosted Carousel asset round trip and real provider Inbox replies.

Dec 15: Settings backup and restore now disclose that IndexedDB/OPFS originals are excluded; saved previews and links may transfer. Clean-browser restore and cancellation verified at 390/1440. Portable original bytes and hosted multi-device assets remain open.

### Team Carousel originals

The scoped Team Carousel original path is integrated in draft PR #11. Preserve local Compose and Calendar. Still needed: deployed hosted proof, larger files and video, portable binary backup, and separately validated provider delivery.

### Dec 15 release candidate and remaining gates

Team Carousel portable JSON recovery is verified per post on isolated browsers; it is not a whole-workspace backup. Keep private images out of the public client link. A hosted restart and restore, larger files, video and provider publishing still need separate evidence.

The local Ads planner's next gate is a truthful draft, approval, results and recovery round trip. A local approval is not approval from a hosted workspace owner and does not contact an ad provider. Keep live Meta Inbox, hosted account sync, real provider publishing and the final four-tool parity exercise separate from this QA.

**Publishing parity checkpoint (Dec 16):** daily Personal account queue templates landed in Settings; shared Team templates, weekday schedules, and provider delivery are follow-on items. See the PUB-01 evidence in the parity register.

**Publishing parity follow-on (Dec 16):** one set of Personal account times can now be restricted to chosen weekdays. Per-weekday time sets, shared Team templates, and provider delivery are still separate work.

### Dec 16 parallel continuation
- Personal scheduling: distinct time sets on selected weekdays, respecting exact account and draft time zone. Shared Team templates and provider delivery still need separate work.
- Competitor observation evidence: explicit public source and observation date for manual records. No automatic scraping, invented numbers, or private competitor metrics.
- Sites & Funnels: project-wide form destination review before file export. Hosted submissions and lead delivery still require separate proof.

## December 16 requirement-first revamp sequence
Use the [A–Z release sequence](REVAMP-ROADMAP.md) as the current phase ordering. Earlier scopes and QA evidence stay available; do not jump from an unverified provider flow to a visual release or change the owner's final logo.

### WhatsApp phone search

Local phone matching verified. Check connected workspace results separately before marking provider coverage complete.

### Consolidation after #109
See [the capability review](MAIN-VERIFICATION.md) for all 21 tracks and separate acceptance steps. Cover the current first-use planner choice and an explicit test destination before exercising write, reload, export and offline use. Verify search independently from platform availability and provider access.

### Paid readiness

Use the [buyer audit](BUYER-AUDIT.md) as the launch checklist. Keep previews separate from permissions. Verify hosted onboarding, a confirmed delivery and failure recovery, included services, full costs, cancellation and data retention before advertising a purchasable plan.

### Buyer audit follow-through
The client example, cost worksheet, optional hosted setup, delivery record and test subscription workflow are implemented. See BUYER-AUDIT.md for production dependencies. Keep live payment processing off until those decisions are made.

## Dec 19 — Owner feedback review

[Review by original feedback line, local checks and remaining release work](FEEDBACK-RECHECK.md).

See [CHANGES.md](../../CHANGES.md) for public bio publishing, social listening, mobile setup, caption checks, report branding and session replies. [Local results and outstanding acceptance](FEEDBACK-RECHECK.md#matrix-follow-up-after-the-new-tools).
