## Verification
- [x] Review current HTML, ZIP, visual form, local test and active-variant behavior.
- [x] Add a single review with direct navigation, accurate hints and no outbound actions.
- [x] Verify actual saved HTML and ZIP after edits, reload, multiple forms and variant switching in desktop and mobile Chromium.
- [x] Recheck Sites version, lead boundary and linked ZIP tests.

## Local evidence

- `scripts/qa_site_form_destinations.py` passed in Chromium at 320, 390 and 1440 px. Covered keyboard focus, second form, HTTP warning, blank/invalid/HTTPS/email states, custom code, reload, active A/B selection, real downloads, stale tabs and an unsaved edit. The review made no sends.
- `scripts/qa_site_lead_boundary.py`, `scripts/qa_site_project_zip.py` and `scripts/qa_site_versions.py` passed at 390 and 1440 px. The existing POST test intercepts the payload at a synthetic localhost fixture only.
- No external form delivery, email app, hosting or live CRM integration was tested.
