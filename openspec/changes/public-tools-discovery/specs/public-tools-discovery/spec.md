## ADDED Requirements

### Requirement: Canonical public tools discovery

The site SHALL list each public utility and its hub once in its XML sitemap.

#### Scenario: Discover the same public pages from navigation and sitemap

- **WHEN** a visitor opens Free tools from the homepage
- **THEN** the hub links directly to the character counter, UTM builder, and best-time calculator
- **AND** each of those pages and the hub declare the same canonical URLs listed in the sitemap

### Requirement: Preview is not delivery

The homepage SHALL distinguish its illustrated workflow preview from real publishing.

#### Scenario: Understand the scope of the homepage illustration

- **WHEN** a visitor sees the workflow illustration
- **THEN** the text states that publishing depends on the channel and account connection
