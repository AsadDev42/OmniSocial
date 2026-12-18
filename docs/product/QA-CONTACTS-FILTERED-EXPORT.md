# Contacts CSV follows what is on screen

Contacts used to download all rows even when search and stage filters hid most of them. With a filter, **Import, export & sync → Export matching contacts** now names and counts the exact rows in the file. With no filter, **Export all contacts** is explicit. An empty result cannot be downloaded. If a different tab changes the stored directory, the click updates the current view without creating a file; the user can review and retry.

Chromium at 320, 390, and 1440 px checked the bytes of actual synthetic downloads in List and Pipeline. A matching contact was included, while records outside the selected stage or search (including a fictional email and phone) were excluded. Empty scope produced no download; a stale view produced no download until reviewed again. Clearing both filters restored a deliberate all-contacts export. No contact data changed, no external requests were made, and the file schema and import path were not changed.

Reproduce: `CHROMIUM_PATH=/path/to/chromium python scripts/qa_contacts_filtered_export.py`. Local browser scope only. Hosted CRM and provider delivery are not verified by this check.
