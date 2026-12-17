## Context
The Studio mounts lazily into Library. Compose opens a different modal which reuses the inventory builder.

## Goals / Non-Goals
Give upload and search priority on phone and desktop, using existing typography, buttons and tokens. Keep the browser-only Compose attachment inventory separate from Studio storage. Keep the Compose modal's order, upload capabilities, file formats, permission checks and saved-item search separate.

## Decisions
Reuse the same upload callbacks and filters. Use a labelled native selector for tool mode; preserve its focus across rerendering. Keep storage mode visible and conserve details in a native disclosure. Put validation/upload results outside the disclosure.
