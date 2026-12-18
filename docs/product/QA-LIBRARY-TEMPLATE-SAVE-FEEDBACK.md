# Template copy reports actual save outcome

Before: a storage quota error left the previous caption on disk, but the shortcut reported success. Reproduced by appending from Library with an existing saved caption.

After: when the draft write fails, the previous caption remains visible and persisted. When editing a queued item, the action explicitly says to save the edit. Normal append/replace still use the same storage and preview.

`qa_library_template_save_feedback.py` checks failed append and replace, retry, exact caption reload and preserved first comment in Chromium at 320, 390 and 1440 px. Synthetic browser-local data only; no provider traffic.
