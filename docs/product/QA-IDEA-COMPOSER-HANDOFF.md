# Idea to Personal draft

Baseline: #48 main 333ab408. The existing Ideas Board captured ideas, moved stages and had one action that silently replaced the open caption and could change its destination or abandon an open edit. The before-state fixture failed because a Cancel choice did not exist.

The new path reuses the board and existing Personal draft storage. It retains multiline notes; rejects equivalent duplicate captures; opens one exact idea only after saved-source and draft checks; does not change the stage, platform/account, other captions, media, dates or Queue. The idea needs an actual review/save in Compose; Canvas/Calendar was not modified.

[Buffer's official Ideas instructions](https://support.buffer.com/articles/creating-ideas-in-buffer-7gu7n0Hyyq) and [draft workflow](https://support.buffer.com/articles/saving-and-scheduling-draft-posts-CBLXg1yFXp) informed the separation. No Buffer account or provider was used. Notes, stage and draft are local; JSON backup evidence is tracked separately.

Local Chromium acceptance: **320, 390 and 1440 CSS px passed**. The test verifies reconciling stale source and draft while the confirm was open, denied browser write preserving the old caption and attachment, focus after stage change, exact reload on the original Instagram account despite the LinkedIn idea tag, and an editable saved Queue Draft with no outbound request. Existing carousel, calendar, conflict and draft persistence regressions passed. Images and dates already in the draft do not change when replacing the caption.
