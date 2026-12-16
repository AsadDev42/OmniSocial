# Visitor planner tour implementation plan

**Goal:** A first-time visitor can decide whether local planning meets their needs, inspect the actual product and carry a draft to the editor without sending it. A returning visitor can open the app directly.

**Architecture:** Keep all ten English marketing pages as standalone HTML, the existing screenshot assets, CSP, token sheet, brand, theme, URL and storage contracts. A single header pattern, contextual next step per page and a no-autoplay product tour are progressive enhancements. No app, API, role, database, publishing, branding or Calendar changes.

**Tech stack:** Native HTML, CSS, existing JavaScript, Chromium/Playwright. [Spec](../../../openspec/changes/visitor-planner-tour/specs/public-website/spec.md).

The owner's latest request moves the marketing redesign up, without implying the separate workspace roadmap is finished. Baseline bcf511c: the live homepage matched checkout. At 1440×870 the Calendar shot starts at y=619px; at 320×870 y=598px. Desktop Resources does not dismiss on Escape. At widths from 861 to 900 the mobile panel falls between two competing breakpoints. The outreach example says three due, lists two, and never updates its total. Features and Roadmap can be read as promising a live shared WhatsApp inbox in browser mode.

- [x] In scripts/qa_visitor_planner.py exercise visible Calendar, real examples, Escape/Tab, manual publishing guidance, narrow menus, follow-up counts, and site-to-Compose handoff. Confirm missing controls on baseline.
- [x] In website/index.html, website/editorial.css and website/website.js build the split hero, example switcher and opt-in close-up, a side-by-side caption trial, interactive practice week and a browser vs server decision path. Keep the existing public anchors, keyboard demo, limits, no-JS content and reduced motion.
- [x] In website/*.html group navigation around product, cost and setup. Give every detail page one real next task and a route forward; separate manual records and backend services. Correct example identity, duplicate calls to action, inaccurate WhatsApp and free-adapter claims. No new tracking or vendor requests.
- [x] Check all ten routes, local hrefs, screenshots, motion, keyboard, handset, Escape and return focus, themes and exact draft handoff. Keep public deployment and provider proof separate from local checks.

Research, 16 Dec: [Buffer](https://buffer.com/) organizes around a creator’s tasks; [Later](https://later.com/) separates audiences; [Hootsuite](https://www.hootsuite.com/) explains handoff across a workflow; [Metricool](https://metricool.com/) separates planning from reporting. Adapt those patterns to the real local product, not their service claims. UI/UX Pro Max query: marketing website visitor journey navigation product demo responsive keyboard focus. Follow visible focus, logical tab order and unobscured content, retaining the approved graphite/violet tokens.
