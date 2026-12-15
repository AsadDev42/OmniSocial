# Marketing website redesign

The old homepage put a text-only example and an equal-weight nine-card
directory before the real editor. The app shortcut was hidden inside the
menu at phone widths. The new site leads with the real calendar and a direct
Open app link, then offers the demo as a separate hands-on section. Workflow
sections use screenshots from the browser app, not generated mockups.
Screenshots contain fictional local records and no provider, contact, or
customer data. The selected OmniSocial wordmark and app theme tokens are
unchanged.

This pass changes the public website, not the app or backend. The homepage,
Features, Platforms, Compare, Pricing, Publishing, MCP, Roadmap, FAQ and
Changelog share a redesigned header, footer, mobile menu and page leads.
Legal and help links, canonical addresses and sitemap routes remain valid.
The editor demonstration still hands off the complete draft in the same
tab without publishing. No feature in the four-tool parity register is
promoted to shipped by this redesign.

## QA

- Browser checks through the /OmniSocial/website/ base path at 320px, 390px,
  768px and 1440px: all ten pages fit, proof images decode, desktop/mobile
  navigation works, theme toggles, and keyboard demo tabs and Compose
  handoff still work.
- Separate route tests: Compare sources, Platforms, launch guides, and the
  13 public routes with sitemap, policy links and handoff. Those are local
  browser checks; do not claim production deployment.
