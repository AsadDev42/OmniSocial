## Why
A total count alone cannot tell which CSV line was rejected or whether a draft will have the intended account and time.
## What changes
Show a paginated line-by-line review before allowing Personal draft import, and keep diagnostics available for files with no valid rows. Guard the pending import against edits from a second tab. Explicitly reject embedded UTC/offset timestamps instead of silently stripping their time component.
## Out of scope
Provider delivery, Team imports, arbitrary column mapping, uploading original files, and changes to brands import.
