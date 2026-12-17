# Keep the selected Sites & Funnels project through reload

A user can own both a website and a funnel. A reload should not silently choose the newer one and offer its ZIP instead.

1. Reproduce selecting a later website page, entering a separate route and Back, refreshing, and downloading the exact ZIP. Repeat on a later Funnel step.
2. Remember the UI selection in the tab only. Re-resolve its stable project/page IDs against persisted browser content before rendering. Do not copy project data or URLs into the tab state.
3. Require a new selection if the project is unavailable, and require a new page choice in the same surviving project if the page was removed.
4. Verify exact ZIP contents, project order, mobile and desktop navigation, reload and deletion. Keep public hosting, site forms, data writes beyond the local fixtures and backend permissions unchanged.
