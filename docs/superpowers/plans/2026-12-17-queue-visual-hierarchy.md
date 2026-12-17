# Queue visual hierarchy

**Owner evidence:** At 843 px the Queue showed a boxed view switch, outlined status buttons, truncated platform/account labels and two primary actions for one empty state. The owner called out the same density throughout the platform. Start here; use the app-wide visual audit to order later slices, not to justify a global border override.

**Journey:** Open Queue with no posts, find the one New post action, create or reopen a draft, find it by platform/account/status, and move to Calendar without changing its layout.

**Scope:** Queue-only CSS in `shadcn.css`, Queue empty markup in `app.js`, and cache revision/diagram. Keep native selects, filters and menu routes, visible keyboard focus, touch targets, exact post links, saved filters, data contracts, logo and design tokens. Leave Calendar and other tab interiors unchanged.

**Verification:** Screenshot the real empty Queue before and after. Test 320/390/843/1024/1440 in both themes: one primary entry, readable filter controls at desktop/tablet, status and filters work with a seeded draft, no clipped layout, keyboard focus, empty-state recovery, untouched Calendar switches. Run current app-wide design checks and exact Queue/Calendar handoff regressions. Do not count this as a full visual redesign or provider test.
