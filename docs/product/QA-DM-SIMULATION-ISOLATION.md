# DM simulation and Contacts

The real browser entry is Campaigns & AI → AI DM assistant. The previous multi-turn test wrote simulated leads, opt-outs and handoffs to Contacts. The previous single-message sandbox also offered Contacts write buttons on test outcomes. Neither test writes Contacts now. Use Contacts itself for real customer edits. Old contacts are not changed or cleaned up automatically.

Chromium at 390px and 1440px: used the same handle as an existing synthetic customer, compared the exact stored Contacts data before/after and after reload. Verified lead capture only after a matching trigger with capture on, STOP suppressing a later reply, handoff preview, changing handles starting a clean thread, and removing fixture-write actions while keeping Copy draft. Two held loopback-model replies could not overwrite newer STOP results.

No real contact, external model, social account or send was used. Actual WhatsApp handoff is not changed or certified by this check.
