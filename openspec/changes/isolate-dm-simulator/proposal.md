## Why

Testing a Comment-to-DM flow currently writes synthetic leads, opt-outs and assignments into the real Contacts list. Using an existing handle can change a real record. The single-message sandbox can also write fixtures into Contacts.

## What changes

Keep both tests separate from Contacts, retain the draft and transcript previews, and demonstrate lead capture only after a matched trigger enables it. A reset, changed handle or newer test must not inherit a late model result or old thread state. Existing Contacts records, production WhatsApp, provider routing and Ads planner remain untouched.
