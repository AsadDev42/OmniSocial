## Why

The local Ads planner promises that drafts, spend-cap decisions, and manual results were saved even when browser storage rejects a write. At the 200-record limit it can silently discard a previous campaign.

## What changes

Persist each campaign change before applying it to the visible list. Keep the current form and stored data on failure, avoid overwriting a list changed in another tab, and reject new drafts at the limit rather than evicting an old one. Explicitly distinguish local approvals from live ad accounts.

## Impact

Local campaign storage and browser UI only. No provider, API, sync, theme, Calendar, or AI DM setting changes.
