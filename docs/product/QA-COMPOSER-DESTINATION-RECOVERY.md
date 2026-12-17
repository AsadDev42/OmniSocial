# Resume a Personal destination chosen before the caption

This is a Compose recovery fix, not a delivery or account connection change. From the real Personal Composer on r292 (`5e097c0`), choosing TikTok and its second fictional account before writing did not save a working draft. Reload reopened Instagram and its available account at 320, 390 and 1440 px.

After the fix, choosing a destination starts a Personal working draft. Reload or Overview → Continue draft opens the same exact account. Untouched defaults still show New post. If the selected account was removed in Accounts, Compose keeps it as unavailable with guidance rather than selecting a different account. Changing the choice does not create a Queue item. Add to Queue and Ready still require a caption.

## Product and technical evidence

Run `CHROMIUM_PATH=/path/to/chromium python scripts/qa_composer_destination_only.py`.

- **320, 390 and 1440 px:** verified initial no-draft state; native destination choices before any text; exact reload and Overview resume; blank Draft/Ready rejection; unrelated Queue edit then Cancel; actual account removal and exact unavailable state after reload; Cancel and confirm discard; actual backup file exported and restored in a separate browser context. An unrelated browser-local Queue row stayed unchanged.
- **Contract:** one optional strictly boolean field on the existing Personal draft, including validated backup. Older drafts/backups without it continue to use the original content check. No extra browser-store key, Queue schema, auth/Team/API, layout, or provider changes.
- **Boundary:** synthetic browser-local evidence only. No hosted connection, outbound message, delivery, or actual account was used.
