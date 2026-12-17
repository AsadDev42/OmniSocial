## ADDED Requirements

### Requirement: Self-hosted Three.js 3D website animation
The public homepage (`website/index.html`) SHALL render an interactive Three.js 3D architectural stage and subtle hero depth backdrop loaded exclusively from same-origin assets under strict CSP (`script-src 'self'`, `style-src 'self'`) without altering OmniSocial's active design tokens, approved logo, or opening product proof visibility.

#### Scenario: Interactive 3D workflow mode switching and theme sync
- **WHEN** a visitor loads `website/index.html` with WebGL enabled and switches between Week calendar, 19 channels, Queue & review, and Brand outreach modes or toggles Light/Dark theme
- **THEN** the Three.js canvas updates the 3D formation and material colors from active design tokens, updates the live status description, and keeps zero horizontal overflow across 320px to 1440px

#### Scenario: Reduced motion and pause control
- **WHEN** a visitor has `prefers-reduced-motion: reduce` enabled or activates the Pause 3D motion control
- **THEN** continuous 3D animation stops immediately, a crisp static frame or fallback remains visible, and the toggle reflects the paused state accessibly

#### Scenario: WebGL unavailable or JavaScript disabled
- **WHEN** WebGL cannot initialize, loses context, or JavaScript is disabled
- **THEN** the homepage displays the accessible static architectural fallback diagram with zero uncaught errors and keeps the opening Calendar screenshot, trial editor, and app entry links fully usable

#### Scenario: Detail pages remain isolated from homepage 3D runtime
- **WHEN** a visitor navigates to any of the nine detail website pages (`features.html` through `faq.html`)
- **THEN** no homepage Three.js script or 3D canvas is mounted on those pages

#### Scenario: A spotlight preview preserves an in-progress homepage draft
- **WHEN** a visitor activates the selected feed channel's 3D spotlight preview in the current tab
- **THEN** the existing editor switches to that channel and focuses its platform selector without navigating, adding history, or replacing the caption, media URL, or first comment
- **AND** opening the link in a new tab keeps the native URL, and WhatsApp still opens its separate messaging workspace
