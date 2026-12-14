# OmniSocial progress

## Dec 14: Owner-journey audit and first implementation chunk

This batch targets the existing workspace, not the approved logo or marketing website. Nothing has been deployed. Use the [QA ledger](QA.md) for measured results and the [feedback log](FEEDBACK.md) for decisions.

- **Fixed:** shared dropdown spacing and forced-colors fallback; populated mobile Team invitation actions; corrected WhatsApp copy to distinguish the owner companion from a real team inbox; Accounts and Compose now show a native picker for all 19 supported platforms.
- **Verified locally:** exact cross-channel preview; same record after Queue and Calendar reload; manual analytics/CSV; two-session team invitations and independent assignment; WhatsApp draft handoff without sending.
- **Open product blockers:** multi-asset upload, required media for Ready, first-run account onboarding, live analytics on screen, closed-registration invite journey, shared WhatsApp assignment and reply, hosted provider credentials/delivery, and legacy fixture review.
- **Requirements added, not shipped:** GoHighLevel-class campaign/ads, funnel and website builders with custom-code mode, AI DMs and voice agents, and account-triggered competitor discovery. [Growth OpenSpec proposal](../../openspec/changes/plan-growth-workspace/proposal.md).
- **Next implementation:** finish media upload → per-destination preview → Ready gate, followed by separating first-run example accounts from own accounts. Test recreate/edit, cross-channel and server paths before touching delivery. Next separately build the shared WhatsApp journey from the authorized inbox to a reply receipt, not another dashboard link.

Update this file after each batch. Mark each module fixed, partial, blocked or not started, list tests actually run, and do not mark an entire release ready from local-only evidence.

## Dec 14: Human-touch design direction

- **Documented:** owner feedback, Pinterest interaction references, natural English UI examples and acceptance checks in [Human touch](HUMAN-TOUCH.md).
- **Planned, not implemented:** final copy and visual craft review after each core flow is usable; audio and voice work deferred by the owner. No change to production voice calls, generated audio, logo or website.


## Dec 14: Requirements-first implementation batch

See the [module build plan](BUILD-PLAN.md) for the sequence and product acceptance criteria. Draft work only; no hosted release or real provider calls.

- **Publishing:** Compose, Queue and server validation now require video before a Reel or Short can become Ready. The scheduler also refuses invalid examples. Incomplete drafts remain editable. Chromium exercised missing/image-only media, reopen, bulk and individual Ready actions, and a direct video link at 390 and 1440px. A URL-format check is not a delivery test.
- **Overview:** Bento prioritizes the actual queue and shortcuts; notes and totals stay below. Chromium exercised populated and empty workspaces at five widths in both themes and checked the real destinations. No marketing-site or logo changes.
- **First-run and invites:** Accounts labels untouched starter examples; newly added accounts are distinct. Browser account lifecycle and invitation journeys were exercised. Closed registration now offers recovery instructions without bypassing account setup.
- **Analytics:** Provider refresh is guarded by the verified source owner. Manual records remain intact. The unscoped legacy route no longer receives the browser's refresh; distinct-user backend checks cover the new boundary. No live provider verification.
- **Security and deferred work:** Reviewed the 28 redacted scanner matches from the prior branch; no production credential was identified among them. [Ordered Carousel media](../../openspec/changes/carousel-media-assets/proposal.md) is an implementation contract, not an upload feature yet. Shared WhatsApp, hosted publishing, full sample isolation, and growth modules remain open. Voice and audio are on hold.

### WhatsApp Inbox in the platform

The existing WhatsApp screen now opens with an in-app conversation list and thread. The backend binds one configured companion installation to one workspace and checks active member roles before serving customer data. The inbox is read-only; team assignment, manual replies and takeover remain open, and a hosted WhatsApp number has not been verified. The marketing site and approved logo are unchanged.
