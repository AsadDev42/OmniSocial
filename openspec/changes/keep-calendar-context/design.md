## Context

Month and Week currently store their own offsets from the current date, so switching leaves the period the user is planning. A confirmation holds an old DOM date even when browser Back traverses another history entry.

## Decisions

- Store a single ISO civil-date cursor in memory. Next Month selects the target month's first date; Next Week adds seven civil days. The switch changes density, not cursor. Today follows the current Karachi date without adopting the browser's timezone.
- Bind each deferred action to the exact Calendar visit, visible period and workspace filter. Check that context again before mutation, including Back followed by Forward. Existing queue version, write-scope, attachment, status and schedule checks still apply. Do not bind post-write Undo to a Calendar view; it remains governed by the exact previously updated row and browser storage.
- Reuse current labels, focus and modal patterns. The UI/UX Pro Max navigation guidance supports preserving history and focus; no new design tokens or CTA are needed.
