## Design

The existing Personal post route already checks browser ownership and the exact saved Queue row before exposing any action. Use it for the existing Overview carousel affordance, and keep focused-view keyboard focus on the Queue context heading. The route bypasses general Queue filters without replacing them; the focused view returns to the filtered list. Browser Back, Forward and reload must retain the exact navigation context. No data or new route is introduced.
