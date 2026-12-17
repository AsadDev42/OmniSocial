## ADDED Requirements

### Requirement: Protect attached originals when removing a Library entry
The browser SHALL remove only the confirmed unchanged Library entry. It SHALL NOT reclaim that entry's original when a saved Queue post or saved composer media refers to it, or when the current durable references cannot be read.

#### Scenario: A newer Queue reference in a second tab
- **WHEN** a user removes an entry from an older Library tab after a second tab saved a post with that original
- **THEN** only the Library entry is removed and the Queue post still downloads its exact file after reload

#### Scenario: Unrelated Library changes while deciding
- **WHEN** another tab saves a different item before a Remove confirmation completes
- **THEN** the newer item is retained if the chosen target is unchanged
- **AND** if the original target changed, the older confirmation does not remove its replacement

#### Scenario: Safe storage cleanup
- **WHEN** the original is unreferenced and current reference stores can be read
- **THEN** ordinary deletion may reclaim it
- **AND** an unreadable reference store leaves the original intact
