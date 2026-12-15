## Why

A browser write failure could display “Flow draft saved,” the provider Test button also saved unrelated edits, and the 31st flow could appear saved but disappear on reload. Reset could replace custom flows without confirmation.

## What changes

Explicit save operations show success only after a real local write. Preserve edits on failure, decline stale writes, enforce the existing 30-flow limit before creating a draft, and confirm before replacing or removing flows. Testing previews current settings without saving. No change to live messaging, Contacts, provider support, or host configuration.
