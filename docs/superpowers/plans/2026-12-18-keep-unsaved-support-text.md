# Confirm before closing unsaved private support text

The requester or staff member opens the account menu → Help and support, types a request or reply, and may hit Close or Escape by mistake. Today either exit drops the only copy, with no notice. The goal is deliberate exit: Cancel keeps exact input and Discard and close drops it without writing anything.

Use the existing modal and safe-default confirmation. A clean dialog closes immediately. Keep all input in the current private dialog only; do not persist draft contents, alter the existing intake/reply endpoints, contact support staff, or add another entry point. A session change still clears private content immediately. If a write is in flight, wait for its outcome rather than hide its receipt.

1. Reproduce both exit paths through the account menu on a disposable configured support server.
2. Add a shared close guard for the button and keyboard.
3. Check empty, discard, exact Cancel retention, clean focus return, and forced session clearing at three widths. Run regular private intake and staff workflow regressions. Keep hosted availability and notifications unverified.
