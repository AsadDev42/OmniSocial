## Decisions

- Reuse the existing entry cards, Team route, dialog primitives and clipboard action.
- Check the exact saved server, email, session and browser owner at every recovery read. Exclude synced, Team, and posted records, and close and remove recovery on storage changes or navigation. Offer draft text recovery, not editing, media replica, or automatic sign-out.
- An eligible row belongs to the selected workspace, is connected and not expired, and is not a manual-only route. The Continue action additionally requires its current successful workspace lookup. No change to the provider-delivery gate.
