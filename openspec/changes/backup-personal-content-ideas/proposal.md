## Why

The browser-local Ideas board was absent from Settings → Export backup. A creator could export before switching devices and still lose their ideas.

## What changes

- Include the exact Personal idea fields in JSON export.
- Validate all submitted idea records before writing; preserve existing data on invalid input or cancellation.
- Use the existing stale-storage check and recovery journal for import.

This adds no provider sync or Team sharing for ideas.
