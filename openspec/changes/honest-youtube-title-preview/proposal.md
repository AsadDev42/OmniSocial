## Why

The YouTube preview trims the first caption line to 100 characters and says it will become the title. A new operator cannot tell whether their original text changed, whether the line is too long, or whether the preview sets metadata at all. The BulkPublish request in this checkout sends caption content, not a separate YouTube title.

## What Changes

- For a YouTube Long video or Reel / Short preview, identify the first line of the effective caption as a suggestion, not a title that will be sent.
- When that line exceeds the 100-character title guide, warn visibly before the preview and announce the change politely. Count Unicode code points, not UTF-16 units, and keep the complete caption.
- Do not show video-title guidance for other platforms or post types. Switching the preview does not change the destination or the saved draft.

## Impact

Browser Composer only. No ready-state validation, caption limit, schema, provider payload, account setting, or brand asset changes. This does not add a title field, validate a live provider, or complete PUB-03. [YouTube video metadata reference](https://developers.google.com/youtube/v3/docs/videos#snippet.title).
