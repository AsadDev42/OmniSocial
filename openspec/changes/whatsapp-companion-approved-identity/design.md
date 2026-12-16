## Decisions

- Copy the canonical dark mark and adaptive favicon byte for byte. The standalone companion build context cannot reference root assets at runtime; the repository's frozen-identity check must detect a mismatched copy.
- Keep the existing 38-pixel mark slot with a neutral companion surface and a 28-pixel decorative image. Its adjacent text remains the accessible product name. Vite prefixes both images for the production mount; no third-party asset request.
- At 320px the old global responsive selector hid the sign-in name and mark. Limit the rule to the compact sidebar; keep the existing navigation labels and spacing.
- The UI/UX Pro Max small-screen review supports preserving the text scale and wrapping. It does not override the approved logo.

## Verification

Serve the built output with the existing dashboard router, using only local fixture login and read endpoints. Check exact SVG bytes, sign-in and sidebar image sizes, Inbox navigation, and logout at a phone and desktop width. Production service and WhatsApp transport are outside this change.
