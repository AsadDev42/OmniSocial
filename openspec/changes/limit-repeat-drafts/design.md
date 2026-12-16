## Journey
Compose → Repeat draft after publishing → select an interval → Repeat through (optional) → save → reopen the draft or see the end date in Queue. When the next prospective draft date is later than that end, show why no draft is made. Use Edit to change the limit, or use the existing stop action to clear cadence and limit together.

## Contract
The date is YYYY-MM-DD and inclusive in the post's time zone. The end date applies to the date of the new repeat draft, not permission to publish the source. It is copied to allowed repeat drafts. Blank means no end date. Team permissions and approval behavior follow the existing repeat interval. Existing copies and fixed scheduled times do not change.

SQLite adds an optional column, default blank, to posts. Validate the date and cadence at authoring and import; fail closed for malformed browser data. Explicit and scheduler repeats share the durable database check. Versioned Personal Sync refuses a replacement that would silently discard the cutoff; the browser keeps posts local when the server does not understand the field. Other data and the existing YouTube title contract are unchanged.

## UI
Reuse the existing labeled date input and field styling. No additional navigation, new buttons, highlights, animations or shortcuts. The field appears only with a selected interval; the hint explains that it is the last date of a draft, not a posting authorization. UI/UX Pro Max's progressive disclosure and label guidance informed this choice.
