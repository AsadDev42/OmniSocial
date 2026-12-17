# Personal image descriptions: Compose, Queue and backup

## Observable workflow

The primary description has one home beside Media. The existing thread-item fields remain in Thread & delayed replies. The description names the actual image in the Compose preview and in a thumbnail for a single-image Personal Queue post. Queue can copy it separately from the caption; the operator must paste it into the destination’s alt text field when posting manually.

The existing `alt_texts[0]` representation survives the same-browser draft, Queue edits, and Personal JSON export and import. A JSON backup of an unqueued draft does not include the physical image. While that image is missing, its old description is read-only for reference; another upload does not inherit it. Explicit removal, replacement, or changing which image is first clears that primary description. Changes to the caption or platform alone do not clear it.

## Browser evidence

- Control at `e839b7920449af5e3044f5ac783a1d096d5bee81`, 390 and 1440 CSS px: the queued description was stored and reopened, but the preview and Queue thumbnail announced generic labels. The field was buried in the thread panel; unqueued reload and JSON dropped the description, and Queue had no direct manual copy.
- `CHROMIUM_PATH=/tmp/chromium python scripts/qa_personal_image_alt_text.py --width 320 --width 390 --width 1440`: three real local Personal browser journeys and three fictional Team scope checks at 320/390/1440. Included typed text and exact clipboard, same-image platform switch, caption-only save, reopen, stale draft conflict, JSON round trip including the detached description and first new upload, changing/removing the photo, and no automatic request for an image URL. Fictional Team and Personal drafts remained separate; Personal export excluded the Team draft. The scope check did not send an API write.
- Separate adjacent browser checks passed for the Library picker (320/390/1440), delayed attachment recovery (390/1440), and five backup/profile cases, including an independent Carousel fixture.
- JavaScript parses and `git diff --check` passed. The static index remains 69,954 bytes.

No platform, scheduler, hosted posting, per-slide alt text, or CSV capability is added or certified here. The app still uses its existing media and thread metadata structures; no schema or provider traffic changed.
