## Why

Server settings presented two identical download controls. It also called
an upload paused for another account's known local data, while the upload
button could still send it after a general confirmation. A failed download
could leave someone without a visible backup action next to that warning.

## What changes

Keep one server download action. When the local owner differs or is unknown,
show contextual backup and recovery options before any request. A known
ownership mismatch blocks upload until an explicit ownership decision.
Do not change server endpoints, the sync schema, or release status.

## Capabilities

- New: `personal-sync`
