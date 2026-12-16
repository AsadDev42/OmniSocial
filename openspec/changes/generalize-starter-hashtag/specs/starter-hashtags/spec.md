## ADDED Requirements

### Requirement: Brand-neutral starters
The built-in hashtag example in the Personal Library and Composer SHALL use a generic label and generic tags without the owner's business name.

#### Scenario: Fresh browser
- **WHEN** a new user opens the Personal Library and uses the Digital marketing example
- **THEN** the copied and prefilled hashtags are generic
- **AND** the example itself is not persisted as a user-saved item

#### Scenario: Existing creator
- **WHEN** an existing user already saved a branded hashtag set or post with that hashtag
- **THEN** those items remain intact across reload, export and reuse in the Composer
