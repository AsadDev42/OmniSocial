# Build plan: requirements before screens

This plan reconciles the owner's OmniSocial feedback with the current app, not with marketing claims or the number of automated tests. Start with [Owner feedback](FEEDBACK.md), [Requirements](REQUIREMENTS.md), [Flows](FLOWS.md), and [Product QA evidence](QA.md). This plan is the order of work. Actual status belongs in [Progress](PROGRESS.md).

## What the product has to let someone do

A creator should be able to connect an account once, select the exact destinations, add media, preview each result, get approval when needed, publish without duplicates, and see what happened. An owner should be able to invite staff, see what they can access, and have a teammate reply to a customer from the workspace. An operator should be able to learn from real results, decide what to try next, and eventually run connected marketing campaigns. Each job needs a visible starting action and a result the user can verify after reload or in another session.

## Work in this order

| Slice | Starting action → outcome | What still has to be proven |
|---|---|---|
| Accounts and publishing | Add account → connect or use a clearly labelled manual route → New post → Upload media → exact previews → review → same item in Planner → delivery status. | First-time demo/data separation, durable ordered Carousel assets, provider-specific capabilities, hosted connection/reconnect and delivery. A Reel format check is not real provider verification. |
| Team and shared WhatsApp | Invite → join with the intended email → receive a real customer message → assign → respond → see a receipt in the same thread. | Closed-registration onboarding, workspace-scoped WhatsApp membership and assignment, explicit pause/resume, opt-out and transport receipts. The owner companion is not a shared inbox. |
| Analytics and competitors | Choose exact account and date range → see source and last refresh → compare → export or turn a finding into a draft. | Source isolation, sync/manual coexistence and real provider QA. Recommend only evidence-backed competitors with reason, date, source, editable shortlist and actionable next step. Missing metrics are not zero. |
| Website and funnels | Create a page or step → preview → submit a test lead → publish a version → roll back if needed. | Lead handoff, version history, custom domain and safe isolated custom-code preview. Keep the existing public OmniSocial site and approved logo unchanged. |
| Campaigns, ads and AI DMs | Draft → see destination, copy, consent and budget → approve → launch or hand off → verify outcome. | Provider readiness, spend controls, audit trail, opt-out, human escalation. No spend or outreach during QA. |
| Voice and creative audio | On hold by owner request. | Do not select or connect a model now. ElevenLabs is an example for when the owner reopens scope, not a provider commitment. |

## Before design, and before a release

1. Read the relevant feedback and compare the existing UI, actual data paths, and competitor practices. Record what exists, what is incomplete, and where the first user gets stuck. Reuse the existing [competitor evidence](COMPETITORS.md) and verify new claims against primary sources.
2. Write the flow by role, including entry point, data owner, permissions, error/recovery paths and the outcome that proves the job is complete. Write the OpenSpec change and preserve documented invariants; do not alter APIs or storage by implication.
3. Only then design the needed screens. Use shared tokens, predictable controls and natural English at the point of action. Use Bento for a scannable Overview, not for sequential work. Keep purple as an accent, preserve routes and features, and avoid invented data or decorative statuses.
4. Run Product QA first from a real UI entry point, including missing basic actions like Upload media. Then run technical checks for persistence, compatibility, permissions, accessibility, keyboard and mobile layouts; label synthetic and provider-backed results separately.
5. For each completed release slice, require an independent rejection review with real evidence. Use owner, operator, creator, investor and failure-seeking perspectives across the review program. Track new passes separately from older runs; never use historical counts or automated scripts as newly completed independent passes.
6. Update the [feedback log](FEEDBACK.md), [progress](PROGRESS.md), and [QA evidence](QA.md) together. No production-ready sign-off without authorized hosted evidence for the provider and workflows being released.

### Shared WhatsApp next gate

Keep the working Inbox entry in OmniSocial. The read path is separate from the write contract: agree assignment ownership and roles, manual reply and bot takeover behavior, provider-window/template rules, and receipt persistence before adding a send action. Test authorized and unauthorized team members against a real staging number before claiming the entire workflow is ready.
