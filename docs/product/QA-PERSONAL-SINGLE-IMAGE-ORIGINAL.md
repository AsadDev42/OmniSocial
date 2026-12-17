# Personal Queue single-image original

## Before / after

Compose downloaded the attached 1440×960 JPEG byte for byte. Saving the same one-image Personal draft and reloading Queue dropped the asset reference and downloaded a 720×480 JPEG instead. This is a file-loss issue for manual publication, not a visual export preference.

Queue now retains and checks the existing device reference and downloads the exact file with its original extension. Its display preview downloads independently with a `-preview` filename. If the original blob or its record is missing, the original action produces no file and shows a visible status. A legacy preview-only row cannot establish an exact original by thumbnail matching. Caption edits and the removal of a referenced Library entry retain the original. Queue downloads do not change post status.

## Verification

- `CHROMIUM_PATH=/tmp/chromium python3 scripts/qa_personal_single_image_original.py`: four widths (320/390/768/1440) in the app's Light and Dark themes; direct JPEG and Library attachment; exact bytes in Compose and Queue, after editing, reload and removal of the Library entry; separate smaller preview, missing-binary message and absence of any substituted download.
- In the 390px Light fixture, library backup downloaded JSON with a preview and device reference only. A real local SQLite account opened the existing Settings download confirmation, which named the two affected references. Cancel preserved exact bytes in local Queue; deliberate confirmation downloaded the unrelated server post and it survived reload. The signed-in Queue's existing verified-channel gate was not bypassed.
- Adjacent Chromium checks: one local WebM (320/390/1440), Compose Carousel (390/1440), Library-to-Carousel (320/390/1440), workspace-only Team WebM (320/390/1440), Team Carousel inter-browser and backup round trip, and Settings sync ownership (390/1440).
- Full backend suite: 830 passing (822 primary + 8 separately run latency-gate module tests). OpenSpec strict validation, JavaScript statics, approved identity and diff checks ran.
- The older standalone media validation fixture stops before testing media; its setup predates the first-run account gate. The current targeted browser test deliberately enters through the current UI.

Only generated media and a disposable loopback server were used. No provider, hosted original upload, live delivery, cross-device original transfer, or calendar/brand change was tested or claimed.
