## ADDED Requirements

### Requirement: Approved identity in the WhatsApp companion

The standalone companion SHALL show the exact approved OmniSocial dark mark on sign-in and the expanded workspace sidebar, and the approved adaptive favicon in the browser tab. Changing the mark SHALL NOT change the existing product name, sign-in, navigation or logout.

#### Scenario: Companion loads under its production prefix

- **WHEN** a visitor opens the standalone companion or its prefixed dashboard path
- **THEN** the mark and favicon resolve from the same origin using the approved SVG bytes
- **AND** sign-in identifies the product on narrow and wide screens without adding to the compact sidebar
