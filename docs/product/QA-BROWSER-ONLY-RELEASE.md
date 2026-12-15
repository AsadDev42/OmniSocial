# Browser-only release: Campaigns, Sites and offline marketing

This release takes the verified browser-only slices from app draft #11 and makes them independently deployable on GitHub Pages. It does not include that draft's backend, hosted Carousel, workspace-role, Settings sync, WhatsApp companion, provider or database changes. The existing public marketing homepage and its motion remain unchanged.

- **Campaigns:** local ads and DM draft actions report actual save outcomes, preserve newer tabs, and never treat a test run as a deliverable. No spend or send. AI DM test content no longer writes Contacts.
- **Sites:** form testing preserves page/variant attribution without writing Contacts or sending sample details. A visual HTML form only submits when a destination is configured. A full-project ZIP has an index and working relative links, and preserves each selected funnel variant.
- **Offline:** a successful initial setup caches public styling and product proof; a missing marketing asset does not block core offline Compose. The service worker bypasses API requests.

Test the staged release from Settings and fresh browser sessions with synthetic data. The UI still states what requires an independently configured backend and provider. This release is not product acceptance for live publishing, real WhatsApp, hosted storage or competitive parity.
