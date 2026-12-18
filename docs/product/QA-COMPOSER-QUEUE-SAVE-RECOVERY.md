# Recover when a Personal post cannot be saved

On r297 at 320px, Queue → Edit → Save changes under a simulated browser write failure kept the edited caption and comment, but after the temporary toast there was no error or next step in the form. The saved row and its sibling were unchanged.

The review area now keeps visible guidance beside the existing Save action. It does not mark the caption invalid, duplicate the Save control, or tell the user their work was saved. On an interrupted transaction the notice says to copy edits before reloading, rather than recommending a blind retry.

Verification: Chromium 320, 390, 1440px, with blocked provider traffic. A failed browser write left the stored queue unchanged. Restoring storage and activating the same Save button updated one original ID with the exact caption and comment, preserved the sibling, and cleared the guidance. Verified after reload. The forced storage error and content are disposable local fixtures; no live provider, Team write, or actual publishing tested.
