## Journey

Library → saved photo → Rotate photo → inspect the original and turn by 90° → Save rotated copy → reopen or Use in Compose. Cancel and Escape leave data alone. Use a labelled dialog, native buttons, preview description, live status, visible errors and return focus. An unchanged orientation is not a new copy.

## Storage and limits

Check file signature, static format and dimensions before the native decode. Cap inputs at 20 MiB, 4,096 pixels per side and 16 million pixels, with output up to the existing 100 MiB file limit. The separate PNG preserves rotated dimensions and transparency; camera metadata is not copied into the derivative. JPEG EXIF orientation is applied at decode. The original blob and Library row are untouched. Do not substitute a thumbnail. Materialise the new binary first, then append one card after checking the original and current library. A full or changed library or failed write leaves other rows intact. No cross-process commit guarantee across OPFS, IndexedDB and localStorage; cleanup is best effort for an unused derivative, never the source.
