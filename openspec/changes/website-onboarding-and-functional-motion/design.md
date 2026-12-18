## Context
The public site is static and the app's workspace account screen already owns authentication.

## Decisions
Use a same-origin allowlisted destination to the existing form, with no credentials or server URL in the handoff. A signed-in visitor keeps ordinary account settings. Keep local draft launch other than sign-in. Remove WebGL from markup and cache; retain source as history. Preview selection and menu opening get short opacity feedback only when reduced motion is off.

## Risks / Trade-offs
A sign-in link is not a hosted identity provider. Browser-local preview and draft handoff remain explicit. Test first-visit state, Back, altered motion preferences and narrow layout.
