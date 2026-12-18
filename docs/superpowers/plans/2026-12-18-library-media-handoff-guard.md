# Keep Library media link confirmation tied to one draft

A Library media link should not overwrite a different active draft or report it was added after the saved draft changed. Preserve the exact attachment, alt text, carousel and scope on stale confirmation. Route to Compose without mutating when it is gated. A successful link-only Personal draft must reopen on reload. A failed storage write must be explicit. No provider or schema changes.
