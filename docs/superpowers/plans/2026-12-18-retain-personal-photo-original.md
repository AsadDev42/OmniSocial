# Retain the original of a Personal post's single image

A creator uploads a full-size photo, saves a Personal draft, and later wants that same file for manual publication. In the existing browser flow Compose downloads 1440×960 exact JPEG bytes; Queue after save and reload downloads only the 720×480 thumbnail. The saved row did not retain a file reference.

1. Reproduce the visible Compose → Save → Queue → reload → download journey, checking exact byte equality and file dimensions.
2. Reuse the existing local attachment metadata and durable binary reader; keep generated preview and original separate. Never infer identity from a thumbnail. On missing original, stop the original download and name the exact fallback.
3. Keep the action in Queue, using existing low-emphasis controls and a concise browser-only note. Test keyboard access, 320px width, both themes, text wrapping and accessibility patterns against locked tokens.
4. Exercise editing, library removal, fresh sessions/absent bytes, honest JSON limits, and existing deliberate server replacement. Run Carousel, device video and Team smoke checks with synthetic data only.
5. No backend or provider delivery behavior, Team roles, imagery, design tokens, calendar geometry or authorized sends change. This ticket is not approval for production or live social tests.
