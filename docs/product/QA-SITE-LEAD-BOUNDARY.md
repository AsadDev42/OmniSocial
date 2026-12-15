# Sites & Funnels lead tests and HTML export

Chromium, 390px and 1440px: entered Sites & Funnels, chose the sample opt-in step, and tested missing/invalid input, storage failure with the form retained, valid attribution, two-tab conflict, reload, and distinct Variant A/B counters. Test names and contact details were not saved to project data or CRM. Existing synthetic customer data remained byte-for-byte unchanged. The preview button did not send anything.

Downloaded the actual visual HTML for Variant B. With no destination, the form was visibly unavailable and did not submit. With an explicitly configured synthetic local endpoint, the exported form issued one POST carrying the entered name/contact and correct project, page and variant. This does not enable hosted lead delivery, a custom domain, or CRM integration. Existing historical CRM entries were not migrated or modified.
