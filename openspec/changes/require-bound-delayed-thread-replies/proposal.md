# Require a bound destination for delayed thread replies

## Why
The delayed thread worker used ordinary direct publishing when it could not send a bound reply. That can place reply content in a new standalone post.

## What changes
- Only dispatch a delayed Nostr reply with a valid root event ID and its original destination scope.
- Keep unsupported, unbound, and destination-changed items as explicit manual work in job diagnostics. Do not send or retry those items automatically.
- Preserve the existing scheduler, provider routes, and bound Nostr reply flow.
