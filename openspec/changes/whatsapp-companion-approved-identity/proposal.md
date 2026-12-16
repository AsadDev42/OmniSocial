## Why

Current main uses a separate green chat illustration in the standalone WhatsApp companion's sign-in, sidebar and browser tab. Historical PR #4 proposed the shared identity, but its old SVGs and site layout must not replace the locked OmniSocial assets.

## What Changes

- Apply the exact approved OmniSocial dark mark and adaptive favicon to the companion only.
- Scope the mobile brand-row hide rule to the compact sidebar so it no longer hides the sign-in identity. Preserve the companion’s navigation, fields, actions and tokens.

## Impact

Two static assets in the companion build and their existing display surfaces. No API, storage, permission, configuration, public marketing, provider or deployment changes.
