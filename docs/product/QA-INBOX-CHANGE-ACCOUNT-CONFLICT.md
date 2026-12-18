# Manual Inbox: receiving account changed in another tab

**Reproduction.** In a disposable local browser, log one message on Instagram account A and save an unsent reply. Open Change account. In a second tab remove account B and add account C. Confirm account B in the stale prompt. On the baseline the Inbox record was rewritten to the removed handle.

**Acceptance.** On the fix, the same attempt leaves the message, reply, account and status untouched. The notice directs the user to reload. Reopening this exact reader now offers current accounts; selecting C changes only the receiving account and survives reload. No external request or send.

Chromium: 320, 390 and 1440 px. Scope: Manual Inbox, browser storage, and the existing account prompt. Connected Inbox, provider messages, hosted permissions and delivery are not verified by this test.
