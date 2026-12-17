# Connected Meta inbox: discovery and acceptance for chunk 20

## Job and baseline
A workspace member who already has a permitted business connection should be able to find the account, read its actual available DMs, reopen an exact conversation, and reply only if allowed. In current main the canonical manual log in Inbox neither fetches nor sends; preserve it as an explicitly manual source. WhatsApp uses its own workspace bridge. The existing Meta automation webhook is not a social inbox and a connected badge is not proof of message permission.

## Separate connection modes
- **Facebook Page Messenger**: use the Page access credential for the exact authorized Page and its task-approved messaging scopes. Pages connected for publishing may not have message access.
- **Instagram with Facebook login**: do not substitute a publishing credential or blindly reuse the Instagram account ID for a linked Page conversations edge. Confirm the saved Page ID/token and scopes.
- **Instagram with Instagram login**: separate host and business permissions; never route its token through the Facebook Graph client. If the vault omits a needed capability, show the exact setup reason rather than polling.
- Provider results should record the platform, application mode, exact workspace connection, and time of successful retrieval, without exposing access tokens.

Official references: [Page Conversations](https://developers.facebook.com/docs/graph-api/reference/page/conversations/), [Instagram messaging](https://developers.facebook.com/documentation/business-messaging/instagram-messaging), [Messenger reply limits](https://developers.facebook.com/docs/messenger-platform/send-messages/), [Conversation Messages](https://developers.facebook.com/docs/graph-api/reference/conversation/messages/).

## Flow slices and fixtures
1. Contract: obtain candidate accounts only for the selected workspace and reader permission. Manual and expired accounts must never become connected Inbox accounts. Without a capable account show how to check Connections, existing manual and WhatsApp functions remain usable. Prefer existing primitives and responsive layout; redesign follows the flow gates rather than duplicating navigation.
2. Read path: bounded conversation list and exact selected conversation history. Treat provider cursors as opaque, never fetch a provider-supplied URL directly, avoid fetching every account on a timer, discard stale workspace/account results, and render sender/text as text. Preserve current session and provider errors distinctly from a verified empty inbox.
3. Reply path: recheck exact conversation and workspace role server-side and enforce the documented allowed reply window from the last inbound timestamp. Never send an automatic test, proactively follow up, or retry uncertain sends. Any uncertain receipt keeps the draft. Record only exact provider acknowledgement as accepted; delivery is distinct. Fixture only for outbound acceptance tests unless a separately authorized test destination is given.
4. Verify at 320/390/1440, loading/empty/error, account switch, same displayed name twice, authorization removed mid-read, expired reply window, exact response receipt, and existing Manual and WhatsApp regression. A synthetic pass is not a live Meta claim. Publishing, Comments (chunk 21), Analytics, logo, Calendar and public website stay untouched.
