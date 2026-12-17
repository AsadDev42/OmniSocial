## Why

Compose's narrow Platform grid placement depended on the field being the first child. The quick-platform shortcuts now mount ahead of it, which left virtually no room for the selected platform label. Queue's desktop toolbar also squeezes platform and workspace names before it lets rows wrap.

## What changes

Place the actual Platform field on the full Compose row at narrow container widths and give its separate helper a predictable position. Reserve readable filter widths in Queue and wrap when needed. Preserve native select behavior, shared chevron inset, forced-colors mode, existing labels, platform list, filters and account selection.
