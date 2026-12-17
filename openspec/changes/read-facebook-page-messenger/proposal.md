# Read the exact connected Facebook Page inbox

Add a scoped, read-only Messenger channel to the workspace inbox. This fills one connected inbox path without borrowing credentials or inbox contracts across platforms. There are no message sends, mutations, background sync, or browser credential storage.

- [Meta Page Conversations](https://developers.facebook.com/docs/graph-api/reference/page/conversations/): Page token with MESSAGING and pages_manage_metadata, pages_read_engagement, and pages_messaging. Retrieve only the Messenger platform.
- [Meta Conversation Messages](https://developers.facebook.com/docs/graph-api/reference/conversation/messages/): use GET on a previously listed conversation's messages. [Message fields](https://developers.facebook.com/docs/graph-api/reference/message/) and [Conversation fields](https://developers.facebook.com/docs/graph-api/reference/conversation/) define the bounded projection.
- Instagram connected through Facebook Login requires a separate Instagram identity and Facebook Page permission check. [Instagram Login](https://developers.facebook.com/documentation/business-messaging/instagram-messaging/changelog/) uses graph.instagram.com and distinct permissions. Neither branch is wired here. Publishing brokers are not authorized Messenger providers by implication.
- Status readiness is a local prerequisite check. An exact /me Page identity is verified before reading; Meta app permissions and authorized live account acceptance are not inferred by tests.

## Setup boundary

An owner/admin must explicitly consent through a Meta app approved for Page Messenger and choose a Page they can message for. The existing Connections → OAuth app → Custom scopes override field (or the authorized Facebook OAuth start request's scopes field) permits opt-in without broadening publisher defaults. The grant needs pages_manage_metadata, pages_read_engagement, and pages_messaging in addition to whichever permissions the owner chooses for publishing.

The existing narrow vault callback has a remaining setup gap: its Page discovery looks for an adapter fetchPages hook, while the Facebook adapter exposes fetchPages only through its triggerTool wrapper. A fallback login user token or unselected Page is not accepted. Provisioning a real selected Page token through that callback and authorized provider acceptance are separate from this reader. The fixture uses a synthetic exact Page credential.
