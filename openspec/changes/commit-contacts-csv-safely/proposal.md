## Why
Contacts CSV import could report uncommitted changes or replace unreadable existing data with only the CSV rows.

## What Changes
Read the current list strictly. Refuse to overwrite a changed or already over-capacity list. Report the actual failure and what to do next; only report added and merged rows after a successful batch save.
