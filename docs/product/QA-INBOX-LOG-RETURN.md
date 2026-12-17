# Return to the exact manual Inbox message

On r255 (9a7616e), choosing Log message from an open reader replaced the reader in browser history. Back returned to results even though the operator hadn’t finished reading. This reproduced at 320, 390 and 1440 px.

Capture now keeps the original reader behind it. Back, Escape and browser Back return focus to that exact record and keep the unfinished capture in the current tab. Save opens the exact new local record while keeping the prior reader reachable. Logging from the plain list still returns to results. History contains no sender, receiving handle or message contents.

## Verified locally

- `scripts/qa_inbox_log_return.py` passed at 320, 390 and 1440 px via rendered controls in Chromium. Two local receiving accounts shared a sender and message. Checked the exact original account on return, cancellation retaining the filter and original record bytes, Forward retaining the unfinished capture, the exact new local receipt after reload, and unchanged list-origin save.
- No provider/API requests or page errors in the isolated run. Strict OpenSpec, JavaScript syntax and diff checks passed. There was no app-shell, appearance, schema, account guard, network transport, new storage key, cache or deployment change.

This does not certify a connected social inbox, hosted sync, Safari or physical phones.

## Receiving accounts arriving after capture opens

The capture could previously keep an obsolete account list when the workspace GET finished during data entry. Only the picker now refreshes after the verified current-workspace read. A previously selected local account stays selected; blank stays blank. The 320/390/1440 browser fixture holds the authorized SQLite-backed GET, then checks the exact arriving Instagram account, excluded YouTube handle, unchanged message, focus, route and storage. The browser makes no writes or provider calls.
