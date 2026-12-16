- [x] Trace Accounts, Compose and Inbox save paths, validation rules and connection navigation.
- [x] Adapt the 320/390/1440 browser workflow and prove the duplicate entry path fails it on the baseline.
- [x] Replace the parallel Accounts entries with the existing short form behind the header action.
- [x] Run the Accounts, Composer and Inbox regressions and check unchanged branding.

Evidence: Chromium 320/390/1440 recovery (cancel, stale filters, exact route, long identity, 100-entry cap, fail-and-retry, cross-tab changes during edit) and Connections/Inbox state fixtures. Compose account retention, first-run isolation, and the Calendar handoff passed at 390/1440. No live account, provider authorization or social delivery was exercised.
