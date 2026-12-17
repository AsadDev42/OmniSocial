## Why

Queue shows an uncertain provider response, but gives an authorized manager no in-app way to record that they checked and confirmed it was not published. The existing API also lets the normal failed-attempt cooldown restart the send after that negative confirmation, without the separate Retry action.

## What changes

- Add exactly one Queue action to record a negative result after checking the original social account. Show it only on an exact, settled attempt and only with the new server contract and the server's authorization flag.
- Match the original attempt ID inside the transaction. If the hold changed or multiple attempts need review, stop rather than clearing a different original attempt.
- After a negative result, require the authorized, separate Retry action before the worker can attempt delivery again. Keep ordinary provider failure backoff unchanged. Do not offer a positive-confirmation action until the submitted version can be distinguished from a newer edit.

## Impact

Queue delivery records, the existing hold-resolution and Retry API, and scheduler claim eligibility. No change to theme, logo, provider credentials, published content, or approval permissions.
