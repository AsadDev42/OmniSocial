# Personal image backup across browser profiles

**Before:** In both isolated 390px and 1440px Chromium runs, the import review named a device attachment, even though it only carried a saved preview and file reference. After import, Queue correctly refused an original download; the same row reopened in Compose still said the original was saved in that browser.

**After:** The import review calls the saved image a preview and continues to disclose that the full-resolution file stays on its source device. Compose checks the exact local file reference, does not offer the original during the check, and identifies the saved preview when the original is absent. A stale original read cannot repaint a replaced attachment or a different draft. Preview similarity is not used to choose a local original.

| Browser check | Result |
|---|---|
| Operator starts with a blank profile, adds a Personal account, attaches a generated 1440×960 JPEG, saves it Ready and exports through Settings | Exact original downloads in both Queue and its same-browser Compose edit. JSON carries a 720×480 preview and a reference, not the original bytes or sign-in settings. |
| A second profile selects the actual backup with two unrelated queued drafts, one exact other local attachment and an unqueued draft | Review identifies the replaced scope in advance. Cancel keeps all four intact, including the exact other original. |
| Operator deliberately confirms replacement and reloads | The imported post is Draft, retaining its caption, comment, account, date, time and exact preview. The same-profile working draft from the archive restores. An unrelated local file with identical preview pixels is not used as the original. |
| Open the imported post in Compose and request its original | Compose says the original is unavailable and this is a saved preview. Neither Queue nor Compose substitutes any file under the original action. The separate preview download returns the exact saved preview. |
| Delay genuine IndexedDB completion, then replace the attachment or cancel out to a separate draft | No original action is suggested while the check is pending; the old result does not repaint either state. The retained queued original and the active replacement remain independently downloadable by their exact bytes. |

Chromium 158 at **390px and 1440px**: `scripts/qa_backup_single_image_profiles.py` passed 10 scenario-width groups; `scripts/qa_json_backup_restore.py` passed both widths; `scripts/qa_backup_draft_attachment_warning.py` passed five groups (queued Carousel and unqueued device draft at both widths; linked draft at 390px). All three exited successfully. Strict OpenSpec, Node syntax and patch checks also passed.

Only generated media, a real browser’s local storage and intercepted checkout assets were used. No production data, provider transport, second physical device, or portable original is demonstrated by this test.
