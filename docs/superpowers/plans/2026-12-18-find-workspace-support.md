# Make workspace support discoverable

The support desk already stores private reports and offers staffed replies on configured servers. It is hidden under the account menu, which sends users looking for settings rather than help.

Move the existing action to Workspace → Help and support; mirror it in More on phones. The account menu loses its duplicate. Workspace Search can discover the same action. Preserve the current work and return keyboard focus after closing. Do not add a route or a second form.

Prove the local guide opens without authentication and saves nothing. Separately use synthetic accounts and a disposable local server to check report, original text, same-key retry, viewer isolation, staff replies and draft protection. No production support host or real delivery is assumed. Logo, tokens, calendar, API contracts and data unchanged.

## Implementation and evidence

- Workspace on desktop, More on mobile, and searching “support record” all open the same private desk. The old profile menu action is gone. The direct Help guide works without sign-in.
- Chromium at 320/390/1440 verifies that signed-out entry opens the guide with no API write; returning from the desk restores focus. On a loopback server, an authenticated requester saves and reopens the exact record, an identical retry returns one record, and an unrelated account cannot read it.
- Separate disposable runs cover staff reply and close, requester reopen and follow-up, lost staff access, pending receipts and unsaved text across Close, Escape and refresh. They make no outside requests or deliveries.
- This is a discoverability repair, not deployment of a staffed help desk. Production operator configuration, real reply availability and notification delivery are not verified.
