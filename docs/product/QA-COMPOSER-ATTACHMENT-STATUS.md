# Compose attachment validation and recovery

Scope: browser-local Compose, Queue, and the existing Team media-link boundary. The publish engine, design, backend contracts, and portable backups are unchanged.

| Check | Observed in Chromium 158 at 390 and 1440 CSS px |
|---|---|
| Control: r273 runtime with functional harness restored | Both originals downloaded byte for byte after reloading Compose, but the visible draft status said the file only lasted until reload, then claimed it was not restored. The harness caught both. |
| Personal: file and draft integrity | First run chose the local planner and added an Instagram account through Compose. PNG selection and replacement worked. Cancel, unsupported text, an actual file one byte above the 100 MiB limit, and a corrupt PNG preserved the previous media, caption, first comment, and account. |
| Original, preview, and Queue | A real saved PNG was downloadable as the original after a same-browser reload. Deleting only the original's local storage index preserved the saved preview, reported the missing original, and did not substitute a download. Reattaching restored the original. A local Ready post kept its date, first comment, and account across Queue reload, downloaded exact original bytes and previewed again in Edit. WebM controls appeared and decoded the fixture. |
| Remote preview | No media GET occurred before the explicit preview action. A simulated HTTPS response produced the correct image, a second response failed and retried without losing the draft. All responses were supplied in-process; nothing was fetched from a provider. |
| Team media boundary | The browser blocked a device attachment before sending a request, kept the Team text, and only sent the exact HTTPS link and Draft status to the synthetic workspace transport. Personal and Team draft text remained separate. This is not proof of hosted delivery. |
| Adjacent checks | Missing-reference recovery still blocks silent Ready saves and supports explicit skip, reattach or link. Delayed/failing IndexedDB writes still keep the previous attachment and typed text without queuing early. |

Run with `CHROMIUM_PATH` set:

- `python scripts/qa_media_validation.py`: 12 passing scenario-width groups (10 real Personal browser groups, and two Team transport-fixture groups).
- `python scripts/qa_media_recovery.py` and `python scripts/qa_device_attachment_pending.py`: two passing widths each.
- Node syntax checks, `git diff --check`, and strict OpenSpec validation also passed.

The result concerns the same browser only. It does not imply original files are included in JSON backups or available on another device.

A held IndexedDB read at 390 px also proves that clicking Save while restoration is pending makes no Queue record and does not leave a field error after the original returns. The actual missing-original checks still apply. See `scripts/qa_composer_restore_pending.py`.
