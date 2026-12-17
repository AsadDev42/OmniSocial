# Facebook Messenger: scoped, explicit human reply

**Implementation plan.** The connected reader is currently read-only; this document is not proof that a message can be sent.

## User job
An authorized editor, admin or owner opens an exact already-existing conversation, writes a reply, and explicitly submits it. The UI preserves the text if blocked or unconfirmed; it never sends automatically. The manual Inbox, WhatsApp companion, Instagram modes, marketing and design system are unchanged.

## Flow and outcome
1. Accept only a signed exact-thread reference from the reader, a bounded plain text body, and a request key. Do not accept a Page ID, sender, recipient, template, URL or permission override from the browser.
2. Recheck role, current connection and verified Page identity. Read the exact provider conversation and prove the connected Page and one other participant. Read bounded recent messages; require strictly less than 24 hours from a valid inbound message by that other participant at dispatch. Outgoing, unknown or future times cannot create a reply window. Block tags, follow-ups, automated replies and attachments for this flow.
3. Persist a minimal atomic attempt record immediately before dispatch. Unique account/thread/body protection holds unresolved attempts even if the browser provides a new key. Do not store plaintext messages, recipients or tokens in the journal. If a dispatching record exists after restart it does not restart the send.
4. Send only the selected user's explicit text through the official Page endpoint. Check the exact recipient and receipt. Provider acceptance is not delivery. On transport error or ambiguous receipt, hold for reconciliation rather than automatically retrying. After authorization changes, expose no result to the now-unauthorized actor.

## Proof
- Exact active workspace/actor/account; force a revoked membership and credential-change race using synthetic fixtures.
- 24-hour boundary, unexpected participant, missing permissions and timeout after possible handoff.
- Double click, recovery after process restart, second key, mismatched provider recipient, explicit no-send modes.
- Browser tries eligible account, wrong workspace, successful fixture acceptance and uncertain outcome with draft intact. Hosted/live provider remains distinct, authorized test destination only.

Official references: [Messenger Send API](https://developers.facebook.com/docs/messenger-platform/send-messages/), [Conversation](https://developers.facebook.com/docs/graph-api/reference/conversation/), [Conversation Messages](https://developers.facebook.com/docs/graph-api/reference/conversation/messages/).

## Implemented backend slice

With the staging-only server flag on, `POST /api/workspaces/:workspaceId/meta-inbox/accounts/:connectionId/conversations/:threadRef/reply` accepts exactly `{text, request_id}` for an authorized operator. Point-in-time window proof, actor binding, replay and digest-only SQLite attempt storage are covered by a local HTTP suite with synthetic provider responses. Ambiguous or negative external responses are conservatively held until inspected in Messenger; there is no retry job. The connected reader remains read-only in the browser until the reply composer and its recovery interactions are verified. Real Meta access and delivery are not exercised.

## Reply composer

An existing connected Facebook thread exposes a single labelled reply form only when its server explicitly advertises support. Opening or loading a thread never dispatches. The form stores draft text in memory only while the Inbox is open. It keeps the text visible and blocks another submit when acceptance cannot be verified. An exact acceptance clears the text and says delivery was not confirmed. Instagram and servers with the feature off stay read-only.
