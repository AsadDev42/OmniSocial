### Home: Calendar rows, the draft form and first proof

Checked against the #64 website in local Chromium, not a provider account.

- Before: the homepage's practice Calendar could fit only six of seven days on one row at 1440px, leaving the last day by itself. After: the **sample** week responds to its own available space. Wide previews fit one row; medium previews balance four then three dates; narrow ones show two dates per row and let the last day span the full row. The working app's Calendar is untouched.
- Before: a WhatsApp instruction sat between the platform selector and the caption, including when Instagram was selected. After: the messaging route sits below the draft action. Opening its separate tab preserved the caption, media link and first comment without creating a draft. This test did not send a message.
- Before: on a 320px viewport the Calendar screenshot started at y=514.3, failing the existing visitor test's y<470 limit. After: the existing 28px heading token at widths up to 360px brought it to y=457.2. The example post itself was visible at y=588. No proof asset, title text, logo or theme token changed.

Verification: scripts/qa_home_week_layout.py covered 320, 390, 560, 980, 981, 1280 and 1440px, light and dark. The unchanged qa_visitor_planner.py, qa_homepage_first_proof.py, qa_home_draft_destinations.py, qa_press_website.py and qa_homepage_text_motion.py passed. This is browser-local website evidence; not a test of live publishing, physical devices or hosted messaging.
