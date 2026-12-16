# Personal Restore replacement preview

Baseline #41 (`3d8505d`), Chromium 390/1440: when a second tab saved a Bio link after the preview opened, the existing guard kept it. When the same save happened before preview in an already-open Settings tab, the dialog omitted the current link from its replacement warning and an accepted Restore replaced it.

Now Restore stops before confirmation if the reviewing tab has not seen a change to a listed category. A fresh tab reports the number of currently saved records to replace; Cancel is the safe default. The same saved baseline is checked at confirmation, including a Personal Composer draft if one is targeted. Unlisted categories, Team data and sign-in settings are unchanged.

`scripts/qa_restore_replacement_preview.py` tests both timings, accurate counts, Cancel, an intentional fresh partial Restore, draft conflict and reload at 390/1440. `qa_backup_restore_conflicts.py` still rejects late writes and verifies an intentional fresh retry; JSON round-trip and the backup-snapshot quota rollback remain separate. Browser-local synthetic data only; no hosted sync, provider or original-device file claims.
