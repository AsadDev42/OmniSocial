## Decisions

- Derive one shared message from the already normalized Personal Composer draft. A draft marked as missing a local file with no saved media link requires reattachment. A Carousel draft with a saved link can only transfer that one link, not a slide set.
- Show the warning only for a draft that is included or will actually be restored. A skipped Team/Personal draft uses the existing explanation.
- Reuse the current Settings confirmation and toast patterns. Cancel stays the safe default, and Compose's existing missing-file guard stays in place. Do not make a separate Settings control or insert new design tokens.
- Queued Carousel previews and media references keep their separate warning and existing original-file protections. This change does not add device file bytes, origin ownership, scheduling or delivery data to a backup.
