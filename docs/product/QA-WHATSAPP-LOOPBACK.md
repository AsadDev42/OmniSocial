# Shared WhatsApp Inbox: loopback Product QA

15 December 2026. Tested on draft PR #11, based on ecbe07a. Run `npm ci` in `backend/` and `whatsapp-tool/`, then `CHROMIUM_PATH=/path/to/chromium python scripts/qa_whatsapp_in_app_inbox.py` with loopback excluded from proxies.

## What passed

- 390px as Editor: actual signed-in workspace selection, empty state to synthetic inbound message, pause/resume, and switching to a workspace without WhatsApp clears the previous thread.
- 1440px as Owner: the test reply stays explicitly “Test reply (not sent)” after reload, and does not increment the service-message meter.
- 1440px as Viewer: no conversation is shown; no write occurs.
- Two real local HTTP servers (OmniSocial API and WhatsApp companion), with in-memory stores and a stub vendor adapter. No external communication, paid feature, or Meta transport receipt was used.

## Product gap: assign to a real teammate

The current hosted assignment control still uses browser-local `sm-employees`, the current sign-in email, and the existing assignment, rather than the authenticated workspace's eligible team roster. A clean browser therefore cannot reliably assign a thread to a teammate from another device. The current server contract stores a free-text assignee rather than validating an active workspace member. Assignment was not a pass in the three role runs above.

Next acceptance: owner assigns an active editor from an independent browser, editor finds the thread under Mine after reload, same-name teammates are distinguishable, pending/viewer/removed/non-workspace users cannot be selected for a new assignment, and legacy assignment labels remain visible without falsely attributing ownership. Keep local demo data separate, enforce writes on the server, and check workspace/thread switch while a write is pending.

Meta staging, provider delivery/reply windows, and hosted production deployment are open. This is not full Product QA.

## Assignment follow-up

- The app now gets eligible teammates from the authenticated Inbox response. Fresh owner browser: choose Editor from the picker. Fresh editor browser at 390px: reload and find that same conversation under Mine. Viewer still sees no team conversation.
- Two same-name teammates have distinct options. API tests cover pending, viewer, out-of-workspace and no-longer-eligible members; prohibited assignments do not change the stored conversation. The migration retains old assignment labels without treating them as a logged-in teammate's assignment. Unassignment doesn't change takeover.
- Existing dry-run transport and the desktop/mobile browser-local draft regression still pass. The signed-in route ran against two local services with a stub vendor adapter; this does not verify live Meta delivery or production rollout.

Full regression after the assignment change: 500/500 OmniSocial backend tests and 205/205 WhatsApp companion tests. The separate 390px and 1440px Compose/Queue boundary check confirms WhatsApp saves only a message draft; the handoff reads test-mode readiness and does not send. No provider credentials or real messages used.
