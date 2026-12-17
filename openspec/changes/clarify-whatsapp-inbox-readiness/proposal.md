## Why

A ready companion URL does not tell the owner that the selected workspace can open its inbox. An unbound workspace currently offers Retry, and an empty inbox can be mistaken for a verified number.

## What Changes

- Distinguish a missing workspace binding, transient service failure, denied access, and a readable empty inbox using existing API outcomes.
- Point an owner or admin with an unbound workspace to the existing setup guide. Explain what saving the URL does and what the server operator must do.
- State that inbox availability does not verify the WhatsApp number or delivery.

## Impact

- Affected specs: whatsapp-inbox
- Affected code: whatsapp-inbox.js and the existing WhatsApp section in index.html
- No backend API, storage, permissions, provider calls, or automation changes.
