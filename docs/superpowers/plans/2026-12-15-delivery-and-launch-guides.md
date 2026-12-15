# Release work after PR #5
- Pin main at 4a5bee4. Keep Calendar, app routes, tokens, and theme unchanged.
- Exercise provider selection with an existing verified ID or exact explicit handle; make empty, unnamed, display-only or mismatched destinations stop before submission in local tests.
- Verify WhatsApp test, unconfirmed, accepted, and delivered/read states are not collapsed. Exercise scoped roles and reload against two local services; do not send a real message.
- Validate the app's MCP setup against a real stdio process on a temporary database. Show configuration only after an explicit valid local account is chosen.
- Use the existing multi-page website templates for MCP setup and historical release notes. Verify home navigation, dated sources, real synthetic-data screen captures, canonical, sitemap, local links and phone layouts.
- Run the focused and full suites. Publish the browser preview separately from any hosted Node/WhatsApp service release; retain staging, consent and full-product QA as outstanding.
