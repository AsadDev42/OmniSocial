## Why
The Contacts file reader can race a later contact edit. The fixed header can obscure the Sites ZIP action.

## What Changes
Check for changes during file reads and keep project downloads reachable.

## Impact
#contacts and #sites only. No API, schema, permissions or migration changes. Test with qa_contacts_csv_commit and qa_site_project_zip.
