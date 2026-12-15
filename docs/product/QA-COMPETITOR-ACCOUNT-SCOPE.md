# Competitor account scope and draft handoff

The Playbook scope picker is the one home for account selection when there is more than one saved destination on a network. The comparison table, Playbook and CSV use the same owned account, matching queue and stored Analytics date/source. If the user leaves the picker on Platform total, the metrics come only from an explicitly recorded total; named rows are never silently summed or substituted. Personal Analytics is excluded when the Compose scope is Team.

Chromium 390px and 1440px fixtures: three saved handles, two owned records, a removed handle with a more recent record, a platform total, and a Team-only queued fixture. Verified the missing record reports no measurement, removed and Team fixtures do not change the Personal count, and CSV shows the exact owned account and recorded source. Cancelling the account picker or draft replacement keeps the old work. Exact recipient, unscheduled Draft status and caption survived reload.

These are isolated synthetic tests. They do not verify connected analytics, external public metrics, automatic competitor discovery or provider delivery. Starter examples remain inspiration only.
