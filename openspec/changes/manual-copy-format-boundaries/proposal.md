## Why

The manual Compose bundle silently drops a saved Personal YouTube title and shortens every Mastodon caption at 500. Queue batch copy drops YouTube titles too. The creator shouldn't need to retype a title or rediscover a missing end of a caption after leaving the app.

## What changes

- Keep the eligible explicit YouTube title separate from its description in the selected Compose bundle and the saved Queue batch copy.
- Copy Mastodon text and reply notes in full. Clarify where 500 is OmniSocial's limit, not a verified Mastodon server limit.
- Leave the copy dialog and selectable output available after clipboard failure.

## Impact

Existing clipboard tasks, caption/preview wording, and Mastodon Ready-validation wording only. No new route, database field, theme, credentials or automation.
