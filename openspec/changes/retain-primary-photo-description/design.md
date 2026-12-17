## Decisions
- Use the existing first entry in `alt_texts`, not a second description competing for the same photo. Keep thread and carousel controls distinct.
- Bind the description to the selected photo: navigating between platform previews does not replace the photo, but removing or selecting a different photo may not give the new image the old description.
- Carry the description through the existing local draft and sanitized backup paths. The backup's preview does not become an original upload because it has an accessible name.
- In the manual posting handoff the description is separate from captions and comments. This is not a claim about a connected provider or delivery.

## Acceptance
Start with a synthetic single photo and a unique description. Verify the field, actual image alternative text, reload, Queue edit, manual copy, backup, and restore in an independent browser profile. Remove or replace the photo and check another post and the pre-existing thread and carousel paths.
