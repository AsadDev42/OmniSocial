## Context
The Calendar-first homepage, existing keyboard image chooser and image enlargement are retained.

## Decisions
Use native `picture` sources at phone width and native links in the active figure. Keep the existing desktop screenshot if the extra phone crop cannot be retrieved. Treat proof images as optional in the service worker so a partial deploy cannot prevent workspace use.

## Non-goals
No mock product UI, duplicated draft form, new marketing destination, or cross-network claim. Example data is synthetic and clearly labelled.
