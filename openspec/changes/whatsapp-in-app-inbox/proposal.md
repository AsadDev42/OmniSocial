## Why

Workspace members need to find WhatsApp conversations inside OmniSocial without a second dashboard login.

## What Changes

- Keep the canonical WhatsApp navigation; put the selected workspace's inbox and threads first.
- Keep connection, automation configuration and additional functions available separately. An unconfigured workspace is not semantically the same as an inbox with no messages.
- Provide authenticated text conversation reads first. Do not create a reply, assignment, automation, media-download or mark-read control that cannot safely work.

## Impact

OmniSocial requests explicitly scoped data through its backend; the companion exposes only a restricted read interface. Customer data is not stored in the browser or served from offline cache. No existing companion capability or configured number is changed.
