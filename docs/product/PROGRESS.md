# OmniSocial progress

## Dec 14: Owner-journey audit and first implementation chunk

This batch targets the existing workspace, not the approved logo or marketing website. Nothing has been deployed. Use the [QA ledger](QA.md) for measured results and the [feedback log](FEEDBACK.md) for decisions.

- **Fixed:** shared dropdown spacing and forced-colors fallback; populated mobile Team invitation actions; corrected WhatsApp copy to distinguish the owner companion from a real team inbox; Accounts and Compose now show a native picker for all 19 supported platforms.
- **Verified locally:** exact cross-channel preview; same record after Queue and Calendar reload; manual analytics/CSV; two-session team invitations and independent assignment; WhatsApp draft handoff without sending.
- **Open product blockers:** multi-asset upload, required media for Ready, first-run account onboarding, live analytics on screen, closed-registration invite journey, shared WhatsApp team access, hosted provider credentials/delivery, and legacy fixture review.
- **Requirements added, not shipped:** GoHighLevel-class campaign/ads, funnel and website builders with custom-code mode, AI DMs and voice agents, and account-triggered competitor discovery. [Growth OpenSpec proposal](../../openspec/changes/plan-growth-workspace/proposal.md).
- **Next implementation:** finish media upload → per-destination preview → Ready gate, followed by separating first-run example accounts from own accounts. Test recreate/edit, cross-channel and server paths before touching delivery. Next separately build the shared WhatsApp journey from the authorized inbox to a reply receipt, not another dashboard link.

Update this file after each batch. Mark each module fixed, partial, blocked or not started, list tests actually run, and do not mark an entire release ready from local-only evidence.

## Dec 14: Human-touch design direction

- **Documented:** owner feedback, Pinterest interaction references, natural English UI examples and acceptance checks in [Human touch](HUMAN-TOUCH.md).
- **Planned, not implemented:** final copy and visual craft review after each core flow is usable; optional audio treatment for creative exports only. No change to production voice calls, generated audio, logo or website.
