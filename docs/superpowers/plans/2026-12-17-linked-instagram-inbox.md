# Facebook-linked Instagram Inbox

Flow: eligible editor/admin/owner opens Inbox → Connected messages → one existing Instagram (Facebook Login) account → verified Page and professional ID → Page conversations filtered to Instagram → open one signed scoped thread → up to 20 bounded text details, read only. No reply, auto-send, webhooks, archived requests claim, attachments, or other account data.

[Meta Page Conversations](https://developers.facebook.com/docs/graph-api/reference/page/conversations/) documents the linked Page credential, MESSAGING task, verified business, Instagram filter, and three list grants. The [Conversation node](https://developers.facebook.com/docs/graph-api/reference/conversation/) and [messages edge](https://developers.facebook.com/docs/graph-api/reference/conversation/messages/) also require pages_messaging. Explicit opt-in requests all four; verified-business/App Review and live consent remain outside fixture proof. [Messages](https://developers.facebook.com/docs/graph-api/reference/v27.0/message/) documents the 20-detail maximum. Recheck thread identity and exact account membership in both envelope and message records. Keep the existing design and no-reply mode.

Verify local fixtures include no-scope/role/identity rejection, wrong participant/message, twenty-cap/no older cursor, exact Page/professional IDs, out-of-scope requests and no provider writes. Regress Facebook Messenger (including conditional reply) and Instagram Login reads.

## Scope and evidence

The account dropdown distinguishes Facebook-linked Instagram from native Instagram Login. The read route uses fixed Facebook Graph v27 endpoints, validates the returned conversation and participants, and releases no more than 20 details. It never fetches third-party media or URLs, follows raw paging URLs, persists messages, or offers Send for this mode. Unknown Page-token expiry is not presented as a lifetime guarantee; known expiry, missing Page task/grants and stale identities require a new approved connection.

Synthetic local tests verify: selected mode and grants, exact Page/account, cross-account/cross-user reference rejection, cap/no history cursor, changed binding, wrong conversation/recipient, and no linked replies even when Page Messenger replies are enabled. Both local browser modes exercise the real API on 320/390/1440px. Provider-hosted OAuth, real Meta Page/app approval, and successful real message reads have not been verified. No release claim.
