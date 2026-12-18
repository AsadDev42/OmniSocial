## Approach

Separate Library search/render from Compose shortcuts. Rank exact names first within each type and preserve insertion order for the rest. Keep each row's original array index for edit and delete. Build only the capped result lists. Count omitted rows in the original status element. No migration; one commit can be reverted without changing saved data.
