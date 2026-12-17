# Bind Comment-to-DM before enabling delivery

The Campaigns UI saved new rules as enabled without a connection. A publishing-only connection was not an appropriate substitute. Save a paused draft, then allow an owner or admin to explicitly enable it for one eligible workspace connection. Preserve signed ingestion, STOP rules, pacing and other automation modules.

The gate uses Facebook Login scopes, not Instagram Login scopes. It checks the saved grant and does not verify app review, webhook deployment or the live provider. References: [Meta Instagram comment moderation](https://developers.facebook.com/documentation/instagram-platform/comment-moderation), [Meta private replies](https://developers.facebook.com/documentation/instagram-platform/private-replies), [Meta messaging permissions](https://developers.facebook.com/docs/graph-api/reference/conversation/messages/), [Meta Page comments](https://developers.facebook.com/docs/graph-api/reference/object/comments).
