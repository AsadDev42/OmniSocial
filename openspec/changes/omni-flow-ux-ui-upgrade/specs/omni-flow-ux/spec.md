## ADDED Requirements

### Requirement: Unobstructed Hero 3D Depth Layer
The homepage hero 3D depth canvas MUST NOT obscure or visually intersect headline copy on desktop or mobile viewports.

#### Scenario: Mobile viewport hides decorative hero 3D canvas
- **WHEN** `website/index.html` renders at viewport width `<= 980px`
- **THEN** `.hero-3d-layer` is hidden and the hero headline, description, CTA, and Calendar proof render without background wireframe overlap

#### Scenario: Desktop viewport anchors hero depth below copy
- **WHEN** `website/index.html` renders at desktop width `> 980px` with motion enabled
- **THEN** `#hero-3d-canvas` renders a subtle architectural perspective floor below the headline zone without overlapping headline text

### Requirement: Interactive 19-Channel 3D Spotlight and Mode Deep-Link
The `#studio-3d` section MUST let visitors inspect individual channels in 3D and jump directly into the matching OmniSocial workspace route.

#### Scenario: Selecting a channel chip spotlights its 3D satellite node
- **WHEN** a visitor activates a `[data-stage-channel]` chip in `#studio-3d`
- **THEN** the chip sets `aria-pressed="true"`, the matching 3D satellite node scales up with a spotlight halo, and `#studio-3d-status` announces that platform's character limit and honest publishing boundary

#### Scenario: Switching 3D mode updates workspace deep-link
- **WHEN** a visitor switches between `calendar`, `channels`, `queue`, and `outreach`
- **THEN** `#studio-3d-cta` updates its target href (`../index.html#calendar`, `#composer`, `#queue`, `#outreach`) and visible label accordingly

### Requirement: Workspace Ergonomics and Non-Blocking Feedback
Core workspace flows MUST prevent floating feedback collisions, expose live post status counts, keep Compose save controls immediately reachable on desktop, and present balanced filters and readable empty states.

#### Scenario: Toast notification avoids covering workspace buttons
- **WHEN** `#toast` becomes visible on desktop viewports
- **THEN** `#toast` anchors in the bottom-right corner without overlapping main-column buttons or composer controls

#### Scenario: Overview surfaces live status counts and interactive first steps
- **WHEN** a user opens `#s-dashboard`
- **THEN** `Post status` rows display live `tabular-nums` counts for Draft, In review, and Ready posts, and empty-state onboarding steps act as direct buttons to Compose, Calendar, and Queue

#### Scenario: Compose provides 1-click platform switching and reachable desktop save bar
- **WHEN** a user opens `#s-composer` on desktop (`>= 1050px`)
- **THEN** quick platform pills synchronize bidirectionally with `#p-platform` and `.composer-review` remains docked near the bottom viewport edge while keeping `#p-text` unobstructed
