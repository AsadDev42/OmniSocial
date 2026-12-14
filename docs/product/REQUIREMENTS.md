# Product requirements

OmniSocial is a team workspace for publishing, customer conversations and marketing. Existing publishing, accounts, analytics, library, outreach, team and WhatsApp functionality must remain reachable. Build the added jobs in real increments rather than adding placeholder navigation.

## Foundations

- Start with creator, owner/admin, editor, viewer, client reviewer and service-operator journeys. A visible control is not a passed journey. Product QA and Technical QA both gate releases.
- One tenant/workspace context for accounts, content, campaigns, contacts, messages and results. Every protected API must enforce workspace and role, not rely on a hidden button. Distinguish local-only assets from hosted data.
- Connect once; store credentials on the server, encrypt at rest, refresh as supported and surface expired permissions on the affected connection. Disconnect deliberately, stop queued delivery and preserve authorized history where appropriate.
- Publish media, caption, tags, first comment and settings supported by each platform, with exact account and platform previews. Keep the same post identity across approval, Queue, Calendar and delivery. Support draft, manual and connected capabilities honestly.
- Keep 19 platform targets: Instagram, Facebook Page, Facebook Group, LinkedIn Profile, LinkedIn Page, YouTube, TikTok, X, Threads, Pinterest, Snapchat, WhatsApp Business, Telegram Channel, Discord, Reddit, Google Business Profile, Bluesky, Mastodon and Tumblr. Do not imply all support every operation.
- English-only workspace, approved logo, neutral design with violet accent, device/keyboard parity, no third-party subscription, paid API activation, outreach, public deployment or ad spend during verification without authorization.

## Expansion order

1. **Publishing and workspace foundation:** finish media, supported-account selection, approval and exact delivery/analytics continuity; repair shared controls and proven workflow blockers.
2. **Shared Inbox and Contacts:** WhatsApp first. Persist inbound events and threads, enforce team assignment, send authorized replies and display real receipt/error states. Unify customer timeline, opt-out, ownership and audit.
3. **Competitor intelligence:** account-triggered suggestions, reviewable shortlist, comparable metrics and source-backed suggestions that can become drafts or tasks. Avoid inventing links or using private competitor data.
4. **Sites and funnels:** visual builder, responsive preview, lead form to Contacts, published version history and custom-domain path. Add isolated custom code preview; normal users should not need code. Website browsing and funnel conversion paths stay distinct.
5. **Campaigns and ads:** draft campaign, channel/creative, linked funnel, objective/budget preview, approval, provider launch, pause and attributed results. Integrate initially with one proven provider; extend according to tested capability.
6. **AI assistants:** draft-first DMs; separately enable tightly scoped autopilot with escalation. Voice notes are a channel capability, not assumed equivalent to phone calls. Phone agent supports inbound, eligible opted-in outbound, human handoff and call outcome on the contact timeline. External effects off until an owner explicitly configures and enables them.

Each increment has an OpenSpec change, isolated tests, rollback notes for anything stateful, explicit live vs local coverage, and an independent rejection pass on the user entry point.
