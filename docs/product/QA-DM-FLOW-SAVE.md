# DM Flow Builder save and recovery

From Campaigns & AI → AI DM assistant, use New flow, Save flow draft, the provider Test draft, Reset starter flows and Delete flow. Verified in synthetic Chromium sessions at 390px and 1440px:

- A refused write retains visible edits, does not add a phantom flow, and allows a retry. A successful draft reopens with the same name.
- A stale tab cannot overwrite newer settings. It keeps the unsaved text on screen and explains that the latest version is available after reload.
- Provider Test does not save preferences. A separate Save provider settings action persists them. A late test response cannot replace a newer STOP outcome.
- Cancelled reset/deletion keeps existing flows. Confirming reset intentionally restores starters. At 30 flows none are evicted; removing one permits adding a replacement that survives reload.

No actual messages, integrations, provider accounts, customer data, or hosted rollout were used.
