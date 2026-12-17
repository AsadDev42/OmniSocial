## Why

An operator needs to open an Instagram post and see the comments Meta actually returns from it inside the Inbox already used for messages. The manual Comments filter is for manually saved records; it does not load Instagram comments. Instagram Login DMs use a different grant and must not be used as a proxy for comments access.

## What Changes

- Extend the existing connected Inbox with a read-only Instagram Comments mode for one selected native Instagram Login account and one verified owned published media item.
- Give comments capability its own gate: the Instagram user token must have `instagram_business_basic` and `instagram_business_manage_comments`. Keep login mode, active workspace and connection, current trusted role, exact professional account ID, and verified ownership separate.
- Add account-scoped, bounded read contracts for the media list and top-level comments. One accessible entry inside Inbox, no second navigation item. Existing local planner, manual Comments, DM reader/reply behavior, branding, design tokens, Calendar and OAuth defaults remain unchanged.
- No write, moderation, ads reporting, comment replies, Instagram DMs, automatic permission expansion, webhooks, automation, background sync, data migration, or customer/provider test in this change. Keep the feature disabled or unavailable until the application path is wired and separately tested.

## Impact

Backend: `backend/src/meta-inbox-read.js`, exact CORS registration and the local provider fixture. Frontend (separate implementation step): `meta-inbox.js` and narrowly scoped styles only if existing components cannot express the flow. Connections offers an explicit optional request for the documented native comment permission; the provider grant still controls availability.
