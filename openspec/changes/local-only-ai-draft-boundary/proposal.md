## Why
The AI DM prototype accepted and persisted provider credentials in the browser, contrary to the product boundary. The option labelled "Ollama on this computer" also accepted nonlocal HTTPS addresses.

## What Changes
Keep rules and optional loopback Ollama drafting, retire the prototype's browser credential fields and discard its old key container without reading it. Keep cloud engine options visible with truthful server-setup status; no direct browser-to-cloud draft request remains.

## Capabilities
- New: `ai-draft-boundary`

## Impact
Campaigns / AI DM settings and browser draft transport only. No new server provider wiring, data-model migration, audience contact, campaign launch, or theme/Calendar change.
