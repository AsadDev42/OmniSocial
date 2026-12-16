# Personal backup snapshot

Baseline #34 (`cf347d9`): after tab B added a Bio link, tab A downloaded a backup missing it while showing success. Restoring that file replaced the target's Bio list with the older single record. The new export reads saved Personal categories, preferences and the saved Personal Composer draft from the same checked browser snapshot. Existing journal or unreadable storage prevents the download. Team posts, sign-in information, unsaved edits and original device-only media stay excluded.

`scripts/qa_personal_backup_snapshot.py` checks the actual Settings download and restore controls in local Chromium with synthetic records. The two-tab file includes the latest saved Bio link and draft and preserves posts, media metadata, analytics, manual Inbox, Outreach and Bio on restore and reload. A quota injection during a core restore rolls back the earlier write. A pending journal prevents partial export. No customer data, provider traffic or original device binary portability tested.

Adjacent `qa_json_backup_restore.py` and `qa_backup_restore_conflicts.py` pass at 390 and 1440 CSS px. Neither verifies hosted multi-device sync.
