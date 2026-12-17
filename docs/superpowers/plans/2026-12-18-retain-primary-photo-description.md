# Keep the description with a Personal post's photo

A creator adds a photo, describes it for someone who can't see it, and later needs the same text when finishing the post from Queue. The basic first step has to be visible next to Media, not in a thread accordion, and the description has to survive interruption.

1. Reproduce the visible Media → description → preview → Queue → edit flow before changing it. Separately reproduce same-browser reload and Settings export/restore in a fresh browser.
2. Keep the existing first `alt_texts` value. Confirm the UI control uses a real label and the photo preview uses its text, not a generic image caption. Do not add a parallel metadata field or duplicate the existing input.
3. Cover five edge cases: no photo, failed/abandoned replacement, accepted different photo, moving between preview destinations, and an unrelated post or workspace. Preserve existing thread and carousel semantics.
4. On manual posting, keep the image description separate from post caption and first comment. The action must not approve, queue, upload or record a publication. Keep the existing original-file/preview distinction on backup.
5. Run the red/green browser case and neighboring Composer, Queue, backup, and carousel checks before strict release validation. Keep the approved brand tokens, Calendar, static HTML budget, API shape and provider delivery unchanged; only the local path is in scope.
