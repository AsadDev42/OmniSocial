## Flow

1. An untouched Personal Compose opens with its current defaults and no saved draft. A deliberate change to the primary platform or account (including selecting a newly added account from the current Personal form) marks the visible destination as part of this working draft.
2. Autosave uses the existing Personal key and compare-before-write guard. The record contains one optional boolean plus the existing platform and handle. A draft restore reapplies the exact values with the existing unavailable-option handling. No requests or status transitions are added.
3. Overview resumes the same draft. Canceling explicit discard leaves it in place; confirming removes the working draft and marker. Opening or editing a Queue post does not mark the separate draft. An old backup without the boolean continues to use the existing rule; a new backup can carry the validated boolean.

## Alternatives and boundaries

Persisting every preset makes all fresh users appear to have drafts. A new preference store would lose the difference between a working draft and the defaults for the next fresh post. Reuse normal help, focus and error states, keep all design tokens and shell unchanged, and do not change Team draft rules or serialization of queued posts.
