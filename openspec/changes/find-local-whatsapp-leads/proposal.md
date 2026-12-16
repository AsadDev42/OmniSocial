## Why
The local #whatsapp Add test conversation prompt stores a number as a display name. Search currently normalizes only the separate phone field, and an old query can hide the new row.

## What Changes
Recognize numeric labels, reset search and triage after successful creation, and report storage failures without inserting an unsaved row.

## Impact
Reuse list buttons and focused thread heading. Keep the browser's sm-wa-local-threads schema and ownership. No migration, API, permissions, provider, or shared data changes. Cover reload, filtering and failure in qa_whatsapp_local_drafts.py.
