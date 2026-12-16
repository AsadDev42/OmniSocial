## Why

Opening Sites & Funnels or refreshing its embedded preview creates extra browser history entries. Back can appear to do nothing and returning to the builder can erase the next screen from Forward history.

## What Changes

Render updated preview documents in a detached copy of the existing sandboxed frame before mounting. Retain the current project, editor, local persistence, layout, viewport controls, export rules, and app routes.

## Impact

- Affected specs: site-preview-history
- Affected code: sites-funnels.js and scripts/qa_site_history.py
