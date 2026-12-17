# Private Support without staff

Before this repair, a server with no configured operators still showed Save reply on an open record. The API correctly rejected the action, but the app said the record changed. The unstaffed view now lets the owner file and read private records without offering unavailable follow-ups. An existing closed record stays readable without Reopen. If staffing ends during an edit, entered reply text remains copyable, and the app explains that it was not recorded.

## Browser evidence

- At 320, 390 and 1440 px, the account-menu journey saved a private request against disposable SQLite, retried for the same receipt, and reopened the exact record read-only. Another account could not see it. No notification or outside request.
- Configured staff reply and close, requester reopen and follow-up, and unrelated account denial still passed at all three widths.
- At 390 px, removing the sole fictional operator during a typed reply produced the actual unavailable error, kept both lines copyable, and left the original revision and history unchanged. Canceling a refresh kept that text. A previously closed record was read-only with no Reopen action; private intake stayed visible.
- The preceding draft-exit checks (Close, Escape, Cancel, discard, pending saves and session clearing) still passed at 320, 390 and 1440 px. Strict OpenSpec, JavaScript syntax, and diff checks passed.

No backend or schema change, configured installation, production account, provider verification, email, notification, or publication.
