## Why

The shared WhatsApp thread silently stops at its most recent 100 messages. An authorized operator needs a way to read older context without losing an unsent reply or crossing a workspace boundary.

## What Changes

- Add bounded thread-history pages to the companion and backend bridge and expose older pages using a server-issued, narrowly scoped cursor.
- Keep first-page compatibility. A deployment without pagination may show the latest messages, but cannot promise older history.
- Keep draft, selected thread and latest results intact when loading an older page.
