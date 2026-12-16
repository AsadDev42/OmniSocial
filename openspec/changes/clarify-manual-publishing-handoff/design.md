## Decisions

- A Personal Ready post with a server ID uses the existing read-only delivery route for that exact server ID. If the session is not signed in, use the existing account setup action. Other views may link to Queue, not clone its control.
- Local Ready posts keep the existing confirmation and manual recording semantics. Do not introduce a status-write path or treat a handoff as evidence of delivery.
- Keep the same control styles, section order and navigation. The guide uses the visible Settings label, and promises only what the target currently does.
