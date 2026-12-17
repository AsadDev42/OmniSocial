## Design
Keep only opaque project/page selection in the tab session. Validate the pair against the saved project before setting UI or export state. An invalid saved page leaves its exact surviving project selected but requires a deliberate page choice. A missing project must not silently point export at another one. A fresh tab without a selection retains ordinary defaults.
