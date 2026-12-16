# Plan and boundaries

1. Trace keyboard-only navigation through the Press header, screenshot dialog, More, profile and workspace search with short viewports. Check actual target bounds and obstruction rather than relying on DOM visibility.
2. Reuse the existing focus token, motion preference and spacing. Keep the header's open popovers above the bottom navigation. Limit their height at every width. Reset only the newly opened popover and fresh search results; leave arrow selection and the page's scroll alone.
3. Re-run after closing and reopening with Escape. Type a broader query in a scrolled result list and navigate from search, then go Back. Verify the reduced-motion Press menu and Enlarge as neighbors.

No changes to assets, theme, Calendar, permissions, API, MCP, backend, persistence or external requests. Roll back by reverting the shell changes.
