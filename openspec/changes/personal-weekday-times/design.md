## Flow and state
Choose a saved Personal account and its posting days. A disclosure offers a visibly labelled optional list for each selected day; blank means use the account's usual times. The existing Save time slots action validates the entire set before one local write. A failed write retains inputs and reports failure. Deselecting a day and saving drops its exception. Use default times clears the account schedule, not another account.

## Data contract
Extend each existing sm-account-queue-times record with optional daySlots, an object mapping weekday keys "0" (Sunday) through "6" (Saturday) to 1–24 normalized HH:MM strings. Keys must be eligible days. Empty overrides are omitted; no daySlots means the old behavior. No migration. Reject malformed Personal schedules in backup preferences rather than broadening the supplied days. A legacy client will not apply exceptions; back up before downgrading.

## Suggestion
Read the weekday of each candidate calendar date in the draft's selected time zone. A day-specific list replaces, never extends, the usual list. Keep the existing booking scope, instant checks and search window. The hint groups days with the same time set. The editor uses the existing fieldset, disclosures, input sizes, labels, spacing and focus treatment.
