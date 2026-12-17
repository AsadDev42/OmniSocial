## Decisions
- Keep parsing, row indices, normalization, account warnings, deduplication, preview and commit in the existing flow. Map normalized column names by index only; do not parse the file again or rewrite cell content.
- Offer six named mappings, require Platform and Caption, and stop a source column being assigned twice. Only a known header is preselected. Unknown headers use their original display text and column number so the owner can make the choice. Leave optional choices blank unless the standard header unambiguously identifies them.
- Preserve known non-mapping fields, including status, first comment and Team markers, at their existing positions and do not offer those positions as sources. Continue rejecting repeated canonical/alias headings. Unknown columns not selected are ignored. State the existing Asia/Karachi default if no time zone is mapped.
- Keep no saved mapping or file data outside the active local flow. Bound the mapping sheet to 80 source columns. Use the existing confirmation dialog and Library importer, without static HTML changes. A standard/template file does not go through this step.

## Test before shipping
Mixed Networks with custom, ambiguous labels and optional fields; cannot reuse a column, explicit choices, two cancels, a protected Team row, physical diagnostics and the saved exact Personal rows after Queue reload. Check the canonical path and protected duplicate header behavior separately.
