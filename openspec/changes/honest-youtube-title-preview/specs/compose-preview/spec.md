## ADDED Requirements

### Requirement: Distinguish a YouTube title suggestion from publishing metadata

The browser Composer SHALL describe the first effective caption line for a YouTube Long video or Short as an advisory title suggestion. The preview SHALL NOT claim it sets the title.

#### Scenario: Long video or Short with an overlong first line
- **WHEN** the first line of the effective YouTube caption exceeds 100 Unicode code points
- **THEN** a visible, politely announced message states the title limit without truncating, rewriting or blocking the saved caption

#### Scenario: Boundary and independent description
- **WHEN** the first line is exactly 100 Unicode code points and later caption lines add description text
- **THEN** the complete first line is shown as a suggestion without a title-length warning

#### Scenario: Preview or post type switches
- **WHEN** another platform or a non-video post type is previewed
- **THEN** the title suggestion and warning clear without modifying the selected account, caption or variants
