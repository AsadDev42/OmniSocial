# WhatsApp: connect in the app, then manage automation

Status: the Inbox source and manual setup handoff are implemented in the frontend and tested with an isolated fixture. Official phone-led signup and live acceptance are open. The owner wants both phone-led setup inside OmniSocial and the existing manual Meta API setup. The phone-led path is not a WhatsApp Web session.

## Screen and flow lock

Keep the current sidebar, WhatsApp inbox, approved logo and shadcn/ui tokens. In the existing WhatsApp setup area use one Connect action, opening a choice between two paths. Active users keep one Manage connection entry; never add a second inbox or duplicate a conversation.

| Option | Journey | Ready only when |
| --- | --- | --- |
| Connect your WhatsApp Business app | An authorized workspace owner opens the official Meta Embedded Signup flow for the existing business number, confirms on their phone using the method Meta presents, then returns to OmniSocial. Do not label it Scan QR unless the approved flow actually presents a QR. | The backend can prove the authorized workspace and number binding and receive a test inbound event. A successful phone prompt is not enough. |
| Connect with Meta Cloud API | An owner who already has an eligible Cloud API setup uses the existing Companion secure setup, registers the callback and links the exact workspace. | Same verification gates; existing verified manual connections and inbox access are not silently replaced. |

Both routes use the official WhatsApp Business Platform. Do not automate through personal WhatsApp Web Linked Devices, store browser session data, import personal chats, or offer unofficial pairing. [WhatsApp Terms](https://www.whatsapp.com/legal/terms-of-service). Owners who only want to read personal chats can open official WhatsApp Web separately.

## Build order

1. Confirm an approved Meta Tech Provider/Solution Partner route and matching Embedded Signup configuration, exact supported app versions/account eligibility, isolated HTTPS Companion, signed webhooks and a test number. [Meta Coexistence docs](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users/) currently describe a verification code and phone confirmation. The exact verification method is Meta-controlled. Disclose that existing linked devices may be unlinked and that some Business app features change during onboarding. Do not modify a production number to test.
2. Build workspace-specific setup and connection states: not configured, waiting for Meta, verifying, connected, reconnect, unavailable. Onboarding cancellation, expired confirmation and wrong workspace must not change any active binding. Deal with scopes and secrets only on the backend. Group chats and any unapproved history are out of scope. No history import in the first release.
3. Wire both routes to the same conversation inbox through the Companion. Show an automation setup step once connected: review-first by default, explicit owner enable, workspace/thread scoping, a human override, stop control, duplicate prevention, failure feedback, opted-in recipients where required, and Meta window/template restrictions. Do not enable automatic sends on login. State any Meta costs before enabling chargeable actions; default to no spend.
4. Run product and defensive release checks: successful test-number setup, cancel/retry, stale/wrong-workspace binding denied, exactly one inbound thread, review-first/no send on connect, explicit rule enable, one approved test reply, human pause stops it, and revocation clears access. Verify manual route still works. Do not show or advertise the new path as live until the official flow and delivery are verified on staging.

No Meta app, host, live inbox or messaging settings were changed when recording this plan. See [live acceptance](LIVE-ACCEPTANCE-CHECKLIST.md).

[Inbox entry implementation and verification](../superpowers/plans/2026-12-18-connected-inbox-entry.md).
